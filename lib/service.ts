import {
  isDistrictSlug,
  SERVICE_KINDS,
  SERVICE_STALE_DAYS,
  SERVICE_TYPE_SLUGS,
  SERVICE_TYPES,
  SPECIES,
  type DistrictSlug,
  type ServiceKind,
  type ServiceType,
  type Species,
} from "@/lib/constants";
import { formatLongDate } from "@/lib/format";

type Schedule = { is_flexible: boolean; start_date: string | null; end_date: string | null };

/** "Düzenli / esnek" ya da "12 Ocak 2027 – 16 Ocak 2027" (tek günse tek tarih). */
export function scheduleText(p: Schedule): string {
  if (p.is_flexible || !p.start_date || !p.end_date) return "Düzenli / esnek";
  if (p.start_date === p.end_date) return formatLongDate(p.start_date);
  return `${formatLongDate(p.start_date)} – ${formatLongDate(p.end_date)}`;
}

/** Türkiye saatine göre bugün (YYYY-MM-DD). */
function todayIstanbul(now: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date(now));
}

/**
 * Yayındaki ilan "eski olabilir" mi? 45 günü geçmişse veya tarih aralığının bitişi geçmişse.
 * Durum değişmez; sadece görünüm.
 */
export function isStaleServicePost(
  p: Schedule & { status: string; published_at: string | null },
  now: number,
): boolean {
  if (p.status !== "published" || !p.published_at) return false;
  if (now - new Date(p.published_at).getTime() > SERVICE_STALE_DAYS * 24 * 60 * 60 * 1000) return true;
  return !p.is_flexible && !!p.end_date && p.end_date < todayIstanbul(now);
}

// ---- Akış filtreleri (URL query) ----

export type ServiceFeedFilters = {
  kind: ServiceKind;
  serviceType: ServiceType | null;
  district: DistrictSlug | null;
  species: Species | null;
  /** Başlıkta arama. */
  q: string;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const MAX_PAGE = 50;

const typeBySlug = new Map<string, ServiceType>(SERVICE_TYPES.map((t) => [SERVICE_TYPE_SLUGS[t], t]));

/** /is-ilanlari query'si: ilan (veren|arayan, varsayılan veren), hizmet, ilce, tur (kedi|kopek|diger), q, sayfa. */
export function parseServiceFeedParams(params: RawParams): ServiceFeedFilters {
  const ilan = first(params.ilan);
  const ilce = first(params.ilce);
  const tur = first(params.tur);
  const page = Number.parseInt(first(params.sayfa), 10);
  return {
    kind: (SERVICE_KINDS as readonly string[]).includes(ilan) ? (ilan as ServiceKind) : "veren",
    serviceType: typeBySlug.get(first(params.hizmet)) ?? null,
    district: isDistrictSlug(ilce) ? ilce : null,
    species: (SPECIES as readonly string[]).includes(tur) ? (tur as Species) : null,
    q: first(params.q).trim().slice(0, 80),
    page: Number.isFinite(page) && page > 1 ? Math.min(page, MAX_PAGE) : 1,
  };
}

export function serviceFeedHref({ kind, serviceType, district, species, q, page }: Partial<ServiceFeedFilters>): string {
  const sp = new URLSearchParams();
  if (kind && kind !== "veren") sp.set("ilan", kind);
  if (serviceType) sp.set("hizmet", SERVICE_TYPE_SLUGS[serviceType]);
  if (district) sp.set("ilce", district);
  if (species) sp.set("tur", species);
  if (q) sp.set("q", q);
  if (page && page > 1) sp.set("sayfa", String(page));
  const qs = sp.toString();
  return qs ? `/is-ilanlari?${qs}` : "/is-ilanlari";
}
