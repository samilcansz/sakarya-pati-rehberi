import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import type { DistrictSlug, LostKind, LostStatus, Species } from "@/lib/constants";
import { isStalePost, lostEventRelative } from "@/lib/lost";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import type { PostClinic } from "@/lib/types";
import { normalizeForSearch } from "@/lib/text";
import { isUuid } from "@/lib/uuid";

/** Akış kartı. */
export type LostPostSummary = {
  id: string;
  kind: LostKind;
  species: Species;
  pet_name: string | null;
  district: string;
  neighborhood: string | null;
  event_date: string;
  /** "3 gün önce kayboldu" (istek anına göre). */
  event_relative: string;
  is_sample: boolean;
  published_at: string;
  cover_path: string | null;
  stale: boolean;
  /** Klinik ilanıysa kliniğin adı ("Onaylı klinik" rozeti). */
  clinic_name: string | null;
};

/** Detay sayfası (ziyaretçinin görebildiği: yayında veya kapanmış). */
export type LostPostDetail = Omit<LostPostSummary, "cover_path" | "published_at" | "clinic_name"> & {
  /** Klinik ilanıysa klinik; iletişim telefonu kliniğin kurumsal numarasıdır. */
  clinic: PostClinic | null;
  distinguishing_marks: string;
  description: string;
  contact_phone: string | null;
  status: Extract<LostStatus, "published" | "resolved">;
  published_at: string | null;
  resolved_at: string | null;
  photos: { id: string; storage_path: string }[];
};

const SUMMARY_COLUMNS =
  "id,kind,species,pet_name,district,neighborhood,event_date,distinguishing_marks,is_sample,published_at,status," +
  "lost_pet_photos(storage_path,sort_order),institution:institutions(name)";

type SummaryRow = Omit<LostPostSummary, "cover_path" | "stale" | "clinic_name" | "event_relative"> & {
  status: LostStatus;
  distinguishing_marks: string;
  lost_pet_photos: { storage_path: string }[];
  institution: { name: string } | null;
};

export type LostFeedQuery = {
  kind?: LostKind | null;
  district?: DistrictSlug | null;
  species?: Species | null;
  q?: string;
  limit: number;
};

export type LostFeedCounts = Record<"tumu" | LostKind, number>;

/** Akışta taranan en fazla ilan (arama uygulamada yapılır; ilan sayısı büyürse veritabanı aramasına geçilmeli). */
const FEED_SCAN_LIMIT = 1000;

/**
 * Yayındaki kayıp/bulundu ilanları, en yeni önce (RLS: herkes published/resolved okur).
 * İlçe ve hayvan türü veritabanında; isim/özellik araması (Türkçe karakter duyarsız) uygulamada süzülür.
 * Sekme sayıları (Tümü/Kayıp/Bulundu) ilan türü dışındaki filtrelere göre hesaplanır.
 */
export async function getLostFeed({ kind, district, species, q, limit }: LostFeedQuery) {
  await connection(); // "eski ilan" ve göreli tarih istek anındaki saate göre hesaplanır
  const supabase = createPublicClient();
  let query = supabase
    .from("lost_pet_posts")
    .select(SUMMARY_COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .order("id", { ascending: true })
    .order("sort_order", { referencedTable: "lost_pet_photos", ascending: true })
    .limit(1, { referencedTable: "lost_pet_photos" })
    .limit(FEED_SCAN_LIMIT);
  if (district) query = query.eq("district", district);
  if (species) query = query.eq("species", species);

  const { data, error } = await query.overrideTypes<SummaryRow[], { merge: false }>();
  if (error) throw new Error(`Kayıp ilanları yüklenemedi: ${error.message}`);

  const needle = normalizeForSearch(q ?? "");
  const matches = needle
    ? data.filter((p) => normalizeForSearch(`${p.pet_name ?? ""} ${p.distinguishing_marks} ${p.neighborhood ?? ""}`).includes(needle))
    : data;
  const counts: LostFeedCounts = { tumu: matches.length, kayip: 0, bulundu: 0 };
  for (const p of matches) counts[p.kind]++;
  const filtered = kind ? matches.filter((p) => p.kind === kind) : matches;

  const now = Date.now();
  const posts: LostPostSummary[] = filtered
    .slice(0, limit)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- özellikler yalnızca arama için; karta gönderilmez
    .map(({ lost_pet_photos, status, institution, distinguishing_marks, ...p }) => ({
      ...p,
      event_relative: lostEventRelative(p, now),
      clinic_name: institution?.name ?? null,
      cover_path: lost_pet_photos[0]?.storage_path ?? null,
      stale: isStalePost({ status, published_at: p.published_at }, now),
    }));
  return { posts, total: filtered.length, counts };
}

/** Hiç yayındaki kayıp/bulundu ilanı var mı? (Boş durum mesajını seçmek için.) */
export async function countPublishedLostPosts(): Promise<number> {
  const supabase = createPublicClient();
  const { count, error } = await supabase
    .from("lost_pet_posts")
    .select("id", { count: "exact", head: true })
    .eq("status", "published");
  if (error) throw new Error(`Kayıp ilanları yüklenemedi: ${error.message}`);
  return count ?? 0;
}

const DETAIL_COLUMNS =
  "id,kind,species,pet_name,district,neighborhood,event_date,distinguishing_marks,description,contact_phone,status,is_sample,published_at,resolved_at," +
  "lost_pet_photos(id,storage_path,sort_order),institution:institutions(name,phone,phone_label)";

type DetailRow = Omit<LostPostDetail, "photos" | "stale" | "clinic" | "event_relative"> & {
  lost_pet_photos: { id: string; storage_path: string }[];
  institution: PostClinic | null;
};

/** Ziyaretçinin görebildiği ilan ya da null (generateMetadata ve sayfa için tekilleştirilir). */
export const getVisibleLostPost = cache(async (id: string): Promise<LostPostDetail | null> => {
  if (!isUuid(id)) return null;
  await connection();
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("lost_pet_posts")
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .in("status", ["published", "resolved"])
    .order("sort_order", { referencedTable: "lost_pet_photos", ascending: true })
    .maybeSingle()
    .overrideTypes<DetailRow, { merge: false }>();
  if (error) throw new Error(`İlan yüklenemedi: ${error.message}`);
  if (!data) return null;
  const { lost_pet_photos, institution, ...rest } = data;
  const now = Date.now();
  return {
    ...rest,
    clinic: institution,
    event_relative: lostEventRelative(rest, now),
    stale: isStalePost(rest, now),
    photos: lost_pet_photos.map(({ id: photoId, storage_path }) => ({ id: photoId, storage_path })),
  };
});

// ---------------------------------------------------------------------------
// Kullanıcının kendi ilanları (/hesabim)
// ---------------------------------------------------------------------------

export type MyLostPost = {
  id: string;
  kind: LostKind;
  species: Species;
  pet_name: string | null;
  district: string;
  status: LostStatus;
  review_note: string | null;
  created_at: string;
  published_at: string | null;
  resolved_at: string | null;
  cover_path: string | null;
};

/** Giriş yapmış kullanıcının kimliği (yoksa null). */
export async function getUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return (data?.claims?.sub as string | undefined) ?? null;
}

/**
 * Kullanıcının kendi ilanları. Yönetici RLS'i bütün ilanları okuyabildiği için
 * user_id ile ayrıca süzülür.
 */
export async function getMyLostPosts(userId: string): Promise<MyLostPost[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lost_pet_posts")
    .select(
      "id,kind,species,pet_name,district,status,review_note,created_at,published_at,resolved_at,lost_pet_photos(storage_path,sort_order)",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("sort_order", { referencedTable: "lost_pet_photos", ascending: true })
    .limit(1, { referencedTable: "lost_pet_photos" })
    .overrideTypes<(Omit<MyLostPost, "cover_path"> & { lost_pet_photos: { storage_path: string }[] })[], { merge: false }>();
  if (error) throw new Error(`İlanların yüklenemedi: ${error.message}`);
  return data.map(({ lost_pet_photos, ...p }) => ({ ...p, cover_path: lost_pet_photos[0]?.storage_path ?? null }));
}

export type EditableLostPost = {
  id: string;
  status: LostStatus;
  review_note: string | null;
  kind: LostKind;
  species: Species;
  pet_name: string | null;
  district: string;
  neighborhood: string | null;
  event_date: string;
  distinguishing_marks: string;
  description: string;
  contact_phone: string | null;
  photos: { id: string; storage_path: string }[];
};

/** Kullanıcının kendi ilanı, fotoğrafları sıralı. Bulunamazsa null. */
export async function getMyLostPost(userId: string, id: string): Promise<EditableLostPost | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lost_pet_posts")
    .select(
      "id,status,review_note,kind,species,pet_name,district,neighborhood,event_date,distinguishing_marks,description,contact_phone,lost_pet_photos(id,storage_path,sort_order)",
    )
    .eq("id", id)
    .eq("user_id", userId)
    .order("sort_order", { referencedTable: "lost_pet_photos", ascending: true })
    .maybeSingle()
    .overrideTypes<(Omit<EditableLostPost, "photos"> & { lost_pet_photos: { id: string; storage_path: string }[] }) | null, { merge: false }>();
  if (error) throw new Error(`İlan yüklenemedi: ${error.message}`);
  if (!data) return null;
  const { lost_pet_photos, ...rest } = data;
  return { ...rest, photos: lost_pet_photos };
}
