import "server-only";
import { cache } from "react";
import type { AnimalSex, DistrictSlug, Species, TriState } from "@/lib/constants";
import { createPublicClient } from "@/lib/supabase/public";
import type { ListingDetail, ListingSummary } from "@/lib/types";
import { normalizeForSearch } from "@/lib/text";
import { isUuid } from "@/lib/uuid";

type Row = {
  id: string;
  title: string;
  species: Species;
  district: string;
  age_text: string | null;
  sex: AnimalSex;
  vaccinated: TriState;
  neutered: TriState;
  is_sample: boolean;
  published_at: string | null;
  adopted_at: string | null;
  institution: { name: string } | null;
  listing_photos: { storage_path: string; alt_text: string | null }[];
};

const SUMMARY_COLUMNS =
  "id,title,species,district,age_text,sex,vaccinated,neutered,is_sample,published_at,adopted_at," +
  "institution:institutions(name),listing_photos(storage_path,alt_text,sort_order)";

function toSummary(r: Row): ListingSummary {
  const { institution, listing_photos, ...rest } = r;
  return {
    ...rest,
    clinic_name: institution?.name ?? null,
    cover_path: listing_photos[0]?.storage_path ?? null,
    cover_alt: listing_photos[0]?.alt_text ?? null,
  };
}

/** Kart sorgusu: yalnızca kapak fotoğrafı (sort_order 0) gelir. */
function summaryQuery() {
  return createPublicClient()
    .from("listings")
    .select(SUMMARY_COLUMNS)
    .order("sort_order", { referencedTable: "listing_photos", ascending: true })
    .limit(1, { referencedTable: "listing_photos" });
}

export type AdoptionFeedQuery = {
  district?: DistrictSlug | null;
  species?: Species | null;
  q?: string;
  limit: number;
};

export type AdoptionFeed = {
  listings: ListingSummary[];
  /** Filtreye uyan toplam ilan. */
  total: number;
  /** Sekme sayıları (ilçe + arama uygulanmış, tür uygulanmamış). */
  counts: Record<"tumu" | Species, number>;
};

/**
 * Sahiplendirme akışı: yayındaki ilanlar, en yeni önce. Klinik adı institutions'tan gelir;
 * clinic_accounts hiçbir herkese açık sorguya katılmaz. RLS: sadece kliniği onaylı ilanlar okunabilir.
 * Başlıkta arama Türkçe karakter duyarsız olduğu için ilçe filtresiyle çekilen ilanlar uygulamada süzülür
 * (yayındaki ilan sayısı küçük; sekme sayıları da aynı listeden hesaplanır).
 */
export async function getAdoptionFeed({ district, species, q = "", limit }: AdoptionFeedQuery): Promise<AdoptionFeed> {
  let query = summaryQuery().eq("status", "published").order("published_at", { ascending: false }).order("id", { ascending: true });
  if (district) query = query.eq("district", district);
  const { data, error } = await query.overrideTypes<Row[], { merge: false }>();
  if (error) throw new Error(`İlanlar yüklenemedi: ${error.message}`);

  const needle = normalizeForSearch(q);
  const matching = (needle ? data.filter((r) => normalizeForSearch(r.title).includes(needle)) : data).map(toSummary);
  const counts = { tumu: matching.length, kedi: 0, kopek: 0, diger: 0 } as AdoptionFeed["counts"];
  for (const l of matching) counts[l.species] += 1;
  const filtered = species ? matching.filter((l) => l.species === species) : matching;
  return { listings: filtered.slice(0, limit), total: filtered.length, counts };
}

/** "Yuvasını bulanlar": sahiplendirilen ilanlar, en yeni sahiplendirilen önce. */
export async function getAdoptedListings(limit = 8): Promise<ListingSummary[]> {
  const { data, error } = await summaryQuery()
    .eq("status", "adopted")
    .order("adopted_at", { ascending: false, nullsFirst: false })
    .limit(limit)
    .overrideTypes<Row[], { merge: false }>();
  if (error) throw new Error(`İlanlar yüklenemedi: ${error.message}`);
  return data.map(toSummary);
}

/** İlan detayının altındaki "Diğer yuva arayanlar": aynı türden 3 ilan, yoksa en yeni ilanlarla tamamlanır. */
export async function getRelatedListings(id: string, species: Species, limit = 3): Promise<ListingSummary[]> {
  const base = () =>
    summaryQuery().eq("status", "published").neq("id", id).order("published_at", { ascending: false }).order("id", { ascending: true });
  const { data: same, error } = await base().eq("species", species).limit(limit).overrideTypes<Row[], { merge: false }>();
  if (error) throw new Error(`İlanlar yüklenemedi: ${error.message}`);
  if (same.length >= limit) return same.map(toSummary);
  const { data: latest, error: e2 } = await base().limit(limit + same.length).overrideTypes<Row[], { merge: false }>();
  if (e2) throw new Error(`İlanlar yüklenemedi: ${e2.message}`);
  const seen = new Set(same.map((r) => r.id));
  return [...same, ...latest.filter((r) => !seen.has(r.id))].slice(0, limit).map(toSummary);
}

/** Hiç yayındaki ilan var mı? (Boş durum mesajını seçmek için.) */
export async function countPublishedListings(): Promise<number> {
  const supabase = createPublicClient();
  const { count, error } = await supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "published");
  if (error) throw new Error(`İlanlar yüklenemedi: ${error.message}`);
  return count ?? 0;
}

type DetailRow = Omit<ListingDetail, "photos"> & {
  listing_photos: { id: string; storage_path: string; alt_text: string | null; sort_order: number }[];
};

const DETAIL_COLUMNS =
  "id,title,species,district,age_text,sex,vaccinated,neutered,health_notes,description,status,is_sample,published_at,adopted_at," +
  "institution:institutions(name,district,phone,phone_label)," +
  "listing_photos(id,storage_path,alt_text,sort_order)";

/**
 * Ziyaretçinin görebildiği ilan (published / adopted, kliniği onaylı) ya da null.
 * generateMetadata ve sayfa aynı istekte çağırdığı için React cache ile tekilleştirilir.
 */
export const getVisibleListing = cache(async (id: string): Promise<ListingDetail | null> => {
  if (!isUuid(id)) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("listings")
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .in("status", ["published", "adopted"])
    .order("sort_order", { referencedTable: "listing_photos", ascending: true })
    .maybeSingle()
    .overrideTypes<DetailRow, { merge: false }>();
  if (error) throw new Error(`İlan yüklenemedi: ${error.message}`);
  if (!data) return null;

  const { listing_photos, ...rest } = data;
  return {
    ...rest,
    photos: listing_photos.map(({ id: photoId, storage_path, alt_text }) => ({ id: photoId, storage_path, alt_text })),
  };
});

/** Ana sayfa carousel'i için ilan (bkz. components/home/adoption-carousel.tsx). */
export type CarouselListing = {
  id: string;
  title: string;
  species: Species;
  district: string;
  age_text: string | null;
  description: string;
  is_sample: boolean;
  clinic_name: string | null;
  cover_path: string | null;
  cover_alt: string | null;
};

/** Yayındaki en yeni sahiplendirme ilanları (varsayılan 6), açıklama ve kapak alt metniyle; tek sorgu. */
export async function getCarouselListings(limit = 6): Promise<CarouselListing[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("listings")
    .select(
      "id,title,species,district,age_text,description,is_sample,institution:institutions(name),listing_photos(storage_path,alt_text,sort_order)",
    )
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .order("id", { ascending: true })
    .order("sort_order", { referencedTable: "listing_photos", ascending: true })
    .limit(1, { referencedTable: "listing_photos" })
    .limit(limit)
    .overrideTypes<
      (Omit<CarouselListing, "clinic_name" | "cover_path" | "cover_alt"> & {
        institution: { name: string } | null;
        listing_photos: { storage_path: string; alt_text: string | null }[];
      })[],
      { merge: false }
    >();
  if (error) throw new Error(`İlanlar yüklenemedi: ${error.message}`);
  return data.map(({ institution, listing_photos, ...l }) => ({
    ...l,
    clinic_name: institution?.name ?? null,
    cover_path: listing_photos[0]?.storage_path ?? null,
    cover_alt: listing_photos[0]?.alt_text ?? null,
  }));
}
