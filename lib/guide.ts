import {
  GUIDE_TYPE_FILTERS,
  INSTITUTION_TYPES,
  isDistrictSlug,
  type DistrictSlug,
  type GuideTypeFilter,
  type InstitutionType,
} from "@/lib/constants";

export type GuideView = "liste" | "harita";

export type GuideFilters = {
  district: DistrictSlug | null;
  type: GuideTypeFilter;
  q: string;
  /** Görünüm (URL: ?gorunum=harita); varsayılan liste. */
  view: GuideView;
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** URL query'sini (ilce, tur, q, gorunum) doğrular; tanınmayan değerler yok sayılır. */
export function parseGuideParams(params: RawParams): GuideFilters {
  const ilce = first(params.ilce);
  const tur = first(params.tur);
  return {
    district: isDistrictSlug(ilce) ? ilce : null,
    type: GUIDE_TYPE_FILTERS.some((f) => f.value === tur) ? (tur as GuideTypeFilter) : "tumu",
    q: first(params.q).trim().slice(0, 80),
    view: first(params.gorunum) === "harita" ? "harita" : "liste",
  };
}

/** Filtrelerden /rehber URL'si üretir; varsayılan değerler URL'ye yazılmaz. */
export function guideHref(filters: Partial<GuideFilters>): string {
  const sp = new URLSearchParams();
  if (filters.district) sp.set("ilce", filters.district);
  if (filters.type && filters.type !== "tumu") sp.set("tur", filters.type);
  if (filters.q && filters.q.trim()) sp.set("q", filters.q.trim());
  if (filters.view === "harita") sp.set("gorunum", "harita");
  const qs = sp.toString();
  return qs ? `/rehber?${qs}` : "/rehber";
}

export function typesForFilter(filter: GuideTypeFilter): readonly InstitutionType[] {
  return GUIDE_TYPE_FILTERS.find((f) => f.value === filter)?.types ?? INSTITUTION_TYPES;
}

/** Sıralama: önce veteriner klinikleri, sonra barınak/bakımevi; her grup içinde ada göre. */
export function compareInstitutions(
  a: { type: InstitutionType; name: string },
  b: { type: InstitutionType; name: string },
): number {
  const group = (t: InstitutionType) => (t === "veteriner_klinigi" ? 0 : 1);
  return group(a.type) - group(b.type) || a.name.localeCompare(b.name, "tr");
}

/** "Hendek'te", "Adapazarı'nda" gibi bulunma hâli (16 ilçe için elle yazıldı; ünlü uyumu ve ünsüz benzeşmesi). */
export const DISTRICT_LOCATIVE: Record<DistrictSlug, string> = {
  adapazari: "Adapazarı'nda",
  akyazi: "Akyazı'da",
  arifiye: "Arifiye'de",
  erenler: "Erenler'de",
  ferizli: "Ferizli'de",
  geyve: "Geyve'de",
  hendek: "Hendek'te",
  karapurcek: "Karapürçek'te",
  karasu: "Karasu'da",
  kaynarca: "Kaynarca'da",
  kocaali: "Kocaali'de",
  pamukova: "Pamukova'da",
  sapanca: "Sapanca'da",
  serdivan: "Serdivan'da",
  sogutlu: "Söğütlü'de",
  tarakli: "Taraklı'da",
};
