import "server-only";
import { DISTRICTS, isDistrictSlug, type DistrictSlug } from "@/lib/constants";
import { createPublicClient } from "@/lib/supabase/public";
import { compareInstitutions, typesForFilter, type GuideFilters } from "@/lib/guide";
import { normalizeForSearch } from "@/lib/text";
import type { Institution } from "@/lib/types";

const COLUMNS =
  "id,name,type,district,address,lat,lng,phone,phone_label,hours,acceptance_notes,website,source_url,last_checked_at";

/**
 * Rehber kayıtları. İlçe ve tür filtresi veritabanında; ada göre arama
 * Türkçe karakter duyarsız olduğu için sunucuda (kayıt sayısı küçük).
 */
export async function getInstitutions(filters: GuideFilters): Promise<Institution[]> {
  const supabase = createPublicClient();
  let query = supabase
    .from("institutions")
    .select(COLUMNS)
    .eq("is_active", true)
    .eq("show_in_directory", true)
    .in("type", [...typesForFilter(filters.type)]);
  if (filters.district) query = query.eq("district", filters.district);

  const { data, error } = await query.returns<Institution[]>();
  if (error) throw new Error(`Kurumlar yüklenemedi: ${error.message}`);

  const needle = normalizeForSearch(filters.q);
  const rows = needle ? data.filter((i) => normalizeForSearch(i.name).includes(needle)) : data;
  return rows.sort(compareInstitutions);
}

/** Rehberde listelenen aktif kurum sayısı (ana sayfa rakam şeridi). */
export async function countActiveInstitutions(): Promise<number> {
  const supabase = createPublicClient();
  const { count, error } = await supabase
    .from("institutions")
    .select("id", { count: "exact", head: true })
    .eq("is_active", true)
    .eq("show_in_directory", true);
  if (error) throw new Error(`Kurum sayısı alınamadı: ${error.message}`);
  return count ?? 0;
}

/** Ana sayfa ilçe haritasındaki mini kurum satırı. */
export type InstitutionPreview = Pick<Institution, "id" | "name" | "type" | "address" | "phone">;

/** Bir ilçenin haritadaki özeti: kurum sayıları + öne çıkan 3 kurum (telefonu olanlar önce). */
export type DistrictOverview = { clinics: number; shelters: number; top: InstitutionPreview[] };

/**
 * Ana sayfa ilçe haritası: tüm ilçelerin sayıları ve mini kartları tek sorguyla (sayfa açılışında).
 * Seçim değişince istemci yeni istek atmaz. Rehberle aynı kural: aktif ve rehberde gösterilen kurumlar.
 */
export async function getDistrictOverview(): Promise<Record<DistrictSlug, DistrictOverview>> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("institutions")
    .select("id,name,type,district,address,phone")
    .eq("is_active", true)
    .eq("show_in_directory", true)
    .returns<(InstitutionPreview & { district: string })[]>();
  if (error) throw new Error(`Kurumlar yüklenemedi: ${error.message}`);

  const overview = Object.fromEntries(
    DISTRICTS.map((d) => [d.slug, { clinics: 0, shelters: 0, top: [] as InstitutionPreview[] }]),
  ) as Record<DistrictSlug, DistrictOverview>;
  const sorted = [...data].sort((a, b) => Number(!a.phone) - Number(!b.phone) || compareInstitutions(a, b));
  for (const { district, ...row } of sorted) {
    if (!isDistrictSlug(district)) continue;
    const entry = overview[district];
    if (row.type === "veteriner_klinigi") entry.clinics++;
    else entry.shelters++;
    if (entry.top.length < 3) entry.top.push(row);
  }
  return overview;
}
