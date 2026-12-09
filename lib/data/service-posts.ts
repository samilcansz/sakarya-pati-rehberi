import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import type {
  DistrictSlug,
  ServiceKind,
  ServiceSpecies,
  ServiceStatus,
  ServiceType,
  Species,
} from "@/lib/constants";
import { isStaleServicePost } from "@/lib/service";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import type { PostClinic } from "@/lib/types";
import { normalizeForSearch } from "@/lib/text";
import { isUuid } from "@/lib/uuid";

type Schedule = { is_flexible: boolean; start_date: string | null; end_date: string | null };

/** Akış kartı. */
export type ServicePostSummary = Schedule & {
  id: string;
  kind: ServiceKind;
  service_type: ServiceType;
  species: ServiceSpecies;
  district: string;
  title: string;
  price_text: string | null;
  is_sample: boolean;
  published_at: string;
  cover_path: string | null;
  stale: boolean;
  /** Klinik ilanıysa kliniğin adı ("Onaylı klinik" rozeti). */
  clinic_name: string | null;
};

/** Detay sayfası (ziyaretçinin görebildiği: yayında veya kapanmış). */
export type ServicePostDetail = Omit<ServicePostSummary, "cover_path" | "published_at" | "clinic_name"> & {
  /** Klinik ilanıysa klinik; iletişim telefonu kliniğin kurumsal numarasıdır. */
  clinic: PostClinic | null;
  description: string;
  contact_phone: string | null;
  status: Extract<ServiceStatus, "published" | "closed">;
  published_at: string | null;
  closed_at: string | null;
  photos: { id: string; storage_path: string }[];
};

const SUMMARY_COLUMNS =
  "id,kind,service_type,species,district,title,price_text,is_flexible,start_date,end_date,is_sample,published_at,status," +
  "service_photos(storage_path,sort_order),institution:institutions(name)";

type SummaryRow = Omit<ServicePostSummary, "cover_path" | "stale" | "clinic_name"> & {
  status: ServiceStatus;
  service_photos: { storage_path: string }[];
  institution: { name: string } | null;
};

export type ServiceFeedQuery = {
  kind: ServiceKind;
  serviceType?: ServiceType | null;
  district?: DistrictSlug | null;
  species?: Species | null;
  q?: string;
  limit: number;
};

export type ServiceFeedCounts = Record<ServiceKind, number>;

/** Akışta taranan en fazla ilan (arama uygulamada yapılır; ilan sayısı büyürse veritabanı aramasına geçilmeli). */
const FEED_SCAN_LIMIT = 1000;

/**
 * Yayındaki iş ilanları, en yeni önce (RLS: herkes published/closed okur).
 * Hayvan türü filtresinde "Fark etmez" ilanları da gösterilir. Başlık araması (Türkçe karakter duyarsız)
 * uygulamada süzülür. Sekme sayıları (Hizmet verenler/Bakıcı arayanlar) ilan tipi dışındaki filtrelere göredir.
 */
export async function getServiceFeed({ kind, serviceType, district, species, q, limit }: ServiceFeedQuery) {
  await connection(); // "eski ilan" hesabı istek anındaki saate göre yapılır
  const supabase = createPublicClient();
  let query = supabase
    .from("service_posts")
    .select(SUMMARY_COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .order("id", { ascending: true })
    .order("sort_order", { referencedTable: "service_photos", ascending: true })
    .limit(1, { referencedTable: "service_photos" })
    .limit(FEED_SCAN_LIMIT);
  if (serviceType) query = query.eq("service_type", serviceType);
  if (district) query = query.eq("district", district);
  if (species) query = query.in("species", [species, "farketmez"]);

  const { data, error } = await query.overrideTypes<SummaryRow[], { merge: false }>();
  if (error) throw new Error(`İş ilanları yüklenemedi: ${error.message}`);

  const needle = normalizeForSearch(q ?? "");
  const matches = needle ? data.filter((p) => normalizeForSearch(p.title).includes(needle)) : data;
  const counts: ServiceFeedCounts = { veren: 0, arayan: 0 };
  for (const p of matches) counts[p.kind]++;
  const filtered = matches.filter((p) => p.kind === kind);

  const now = Date.now();
  const posts: ServicePostSummary[] = filtered.slice(0, limit).map(({ service_photos, status, institution, ...p }) => ({
    ...p,
    clinic_name: institution?.name ?? null,
    cover_path: service_photos[0]?.storage_path ?? null,
    stale: isStaleServicePost({ ...p, status }, now),
  }));
  return { posts, total: filtered.length, counts };
}

/** Bu sekmede (ilan tipinde) hiç yayındaki ilan var mı? (Boş durum mesajını seçmek için.) */
export async function countPublishedServicePosts(kind: ServiceKind): Promise<number> {
  const supabase = createPublicClient();
  const { count, error } = await supabase
    .from("service_posts")
    .select("id", { count: "exact", head: true })
    .eq("status", "published")
    .eq("kind", kind);
  if (error) throw new Error(`İş ilanları yüklenemedi: ${error.message}`);
  return count ?? 0;
}

const DETAIL_COLUMNS =
  "id,kind,service_type,species,district,title,description,price_text,is_flexible,start_date,end_date,contact_phone,status,is_sample,published_at,closed_at," +
  "service_photos(id,storage_path,sort_order),institution:institutions(name,phone,phone_label)";

type DetailRow = Omit<ServicePostDetail, "photos" | "stale" | "clinic"> & {
  service_photos: { id: string; storage_path: string }[];
  institution: PostClinic | null;
};

/** Ziyaretçinin görebildiği ilan ya da null (generateMetadata ve sayfa için tekilleştirilir). */
export const getVisibleServicePost = cache(async (id: string): Promise<ServicePostDetail | null> => {
  if (!isUuid(id)) return null;
  await connection();
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("service_posts")
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .in("status", ["published", "closed"])
    .order("sort_order", { referencedTable: "service_photos", ascending: true })
    .maybeSingle()
    .overrideTypes<DetailRow, { merge: false }>();
  if (error) throw new Error(`İlan yüklenemedi: ${error.message}`);
  if (!data) return null;
  const { service_photos, institution, ...rest } = data;
  return {
    ...rest,
    clinic: institution,
    stale: isStaleServicePost(rest, Date.now()),
    photos: service_photos.map(({ id: photoId, storage_path }) => ({ id: photoId, storage_path })),
  };
});

// ---------------------------------------------------------------------------
// Kullanıcının kendi ilanları (/hesabim)
// ---------------------------------------------------------------------------

export type MyServicePost = {
  id: string;
  kind: ServiceKind;
  service_type: ServiceType;
  title: string;
  district: string;
  status: ServiceStatus;
  review_note: string | null;
  created_at: string;
  published_at: string | null;
  closed_at: string | null;
  cover_path: string | null;
};

/**
 * Kullanıcının kendi iş ilanları. Yönetici RLS'i bütün ilanları okuyabildiği için
 * user_id ile ayrıca süzülür.
 */
export async function getMyServicePosts(userId: string): Promise<MyServicePost[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_posts")
    .select("id,kind,service_type,title,district,status,review_note,created_at,published_at,closed_at,service_photos(storage_path,sort_order)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("sort_order", { referencedTable: "service_photos", ascending: true })
    .limit(1, { referencedTable: "service_photos" })
    .overrideTypes<(Omit<MyServicePost, "cover_path"> & { service_photos: { storage_path: string }[] })[], { merge: false }>();
  if (error) throw new Error(`İş ilanların yüklenemedi: ${error.message}`);
  return data.map(({ service_photos, ...p }) => ({ ...p, cover_path: service_photos[0]?.storage_path ?? null }));
}

export type EditableServicePost = Schedule & {
  id: string;
  status: ServiceStatus;
  review_note: string | null;
  kind: ServiceKind;
  service_type: ServiceType;
  species: ServiceSpecies;
  district: string;
  title: string;
  description: string;
  price_text: string | null;
  contact_phone: string | null;
  photos: { id: string; storage_path: string }[];
};

/** Kullanıcının kendi iş ilanı, fotoğrafları sıralı. Bulunamazsa null. */
export async function getMyServicePost(userId: string, id: string): Promise<EditableServicePost | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_posts")
    .select(
      "id,status,review_note,kind,service_type,species,district,title,description,price_text,is_flexible,start_date,end_date,contact_phone,service_photos(id,storage_path,sort_order)",
    )
    .eq("id", id)
    .eq("user_id", userId)
    .order("sort_order", { referencedTable: "service_photos", ascending: true })
    .maybeSingle()
    .overrideTypes<(Omit<EditableServicePost, "photos"> & { service_photos: { id: string; storage_path: string }[] }) | null, { merge: false }>();
  if (error) throw new Error(`İlan yüklenemedi: ${error.message}`);
  if (!data) return null;
  const { service_photos, ...rest } = data;
  return { ...rest, photos: service_photos };
}
