import { isDistrictSlug, SPECIES, type DistrictSlug, type Species } from "@/lib/constants";

export type FeedFilters = {
  district: DistrictSlug | null;
  species: Species | null;
  /** İlan başlığında arama (büyük/küçük harf ve Türkçe karakter duyarsız). */
  q: string;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const MAX_PAGE = 50;

/** /sahiplendirme query'si: ilce, tur (kedi|kopek|diger), q, sayfa. Tanınmayan değerler yok sayılır. */
export function parseFeedParams(params: RawParams): FeedFilters {
  const ilce = first(params.ilce);
  const tur = first(params.tur);
  const page = Number.parseInt(first(params.sayfa), 10);
  return {
    district: isDistrictSlug(ilce) ? ilce : null,
    species: (SPECIES as readonly string[]).includes(tur) ? (tur as Species) : null,
    q: first(params.q).trim().slice(0, 80),
    page: Number.isFinite(page) && page > 1 ? Math.min(page, MAX_PAGE) : 1,
  };
}

export function feedHref({ district, species, q, page }: Partial<FeedFilters>): string {
  const sp = new URLSearchParams();
  if (district) sp.set("ilce", district);
  if (species) sp.set("tur", species);
  if (q && q.trim()) sp.set("q", q.trim());
  if (page && page > 1) sp.set("sayfa", String(page));
  const qs = sp.toString();
  return qs ? `/sahiplendirme?${qs}` : "/sahiplendirme";
}
