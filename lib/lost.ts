import {
  isDistrictSlug,
  LOST_KINDS,
  LOST_STALE_DAYS,
  SPECIES,
  type DistrictSlug,
  type LostKind,
  type Species,
} from "@/lib/constants";

const SPECIES_WORD: Record<Species, string> = { kedi: "kedi", kopek: "köpek", diger: "hayvan" };

/** Başlık alanı yok; türden türetilir: "Kayıp kedi · Pamuk", "Bulunan köpek". */
export function lostPostTitle(p: { kind: LostKind; species: Species; pet_name: string | null }): string {
  const base = `${p.kind === "kayip" ? "Kayıp" : "Bulunan"} ${SPECIES_WORD[p.species]}`;
  return p.pet_name?.trim() ? `${base} · ${p.pet_name.trim()}` : base;
}

/** "Kaybolma tarihi" / "Bulunma tarihi" */
export function lostDateLabel(kind: LostKind): string {
  return kind === "kayip" ? "Kaybolma tarihi" : "Bulunma tarihi";
}

/** Yayında 60 günü geçmiş ve kapanmamış ilan "eski olabilir" sayılır. */
export function isStalePost(p: { status: string; published_at: string | null }, now: number): boolean {
  if (p.status !== "published" || !p.published_at) return false;
  return now - new Date(p.published_at).getTime() > LOST_STALE_DAYS * 24 * 60 * 60 * 1000;
}

// ---- Akış filtreleri (URL query) ----

export type LostFeedFilters = {
  kind: LostKind | null;
  district: DistrictSlug | null;
  species: Species | null;
  /** İsim veya özellik araması (ad, belirgin özellikler, mahalle). */
  q: string;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const MAX_PAGE = 50;

/** /kayip-ilanlari query'si: ilan (kayip|bulundu), ilce, tur (kedi|kopek|diger), q, sayfa. */
export function parseLostFeedParams(params: RawParams): LostFeedFilters {
  const ilan = first(params.ilan);
  const ilce = first(params.ilce);
  const tur = first(params.tur);
  const page = Number.parseInt(first(params.sayfa), 10);
  return {
    kind: (LOST_KINDS as readonly string[]).includes(ilan) ? (ilan as LostKind) : null,
    district: isDistrictSlug(ilce) ? ilce : null,
    species: (SPECIES as readonly string[]).includes(tur) ? (tur as Species) : null,
    q: first(params.q).trim().slice(0, 80),
    page: Number.isFinite(page) && page > 1 ? Math.min(page, MAX_PAGE) : 1,
  };
}

export function lostFeedHref({ kind, district, species, q, page }: Partial<LostFeedFilters>): string {
  const sp = new URLSearchParams();
  if (kind) sp.set("ilan", kind);
  if (district) sp.set("ilce", district);
  if (species) sp.set("tur", species);
  if (q) sp.set("q", q);
  if (page && page > 1) sp.set("sayfa", String(page));
  const qs = sp.toString();
  return qs ? `/kayip-ilanlari?${qs}` : "/kayip-ilanlari";
}

/** Kartta fotoğraf üstündeki ad; ad yoksa "İsimsiz köpek". */
export function lostPetName(p: { species: Species; pet_name: string | null }): string {
  return p.pet_name?.trim() || `İsimsiz ${SPECIES_WORD[p.species]}`;
}

/** Türkiye saatine göre bugün (YYYY-MM-DD). */
function todayIstanbul(now: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date(now));
}

const RELATIVE = new Intl.RelativeTimeFormat("tr-TR", { numeric: "auto" });

/** "3 gün önce kayboldu", "dün bulundu", "2 hafta önce kayboldu" (tarih yalnızca gün). */
export function lostEventRelative(p: { kind: LostKind; event_date: string }, now: number): string {
  const days = Math.max(
    0,
    Math.round((Date.parse(todayIstanbul(now)) - Date.parse(p.event_date)) / (24 * 60 * 60 * 1000)),
  );
  const when =
    days < 7
      ? RELATIVE.format(-days, "day")
      : days < 30
        ? RELATIVE.format(-Math.floor(days / 7), "week")
        : days < 365
          ? RELATIVE.format(-Math.floor(days / 30), "month")
          : RELATIVE.format(-Math.floor(days / 365), "year");
  return `${when} ${p.kind === "kayip" ? "kayboldu" : "bulundu"}`;
}

/** WhatsApp paylaşım bağlantısı (numara içermez; kişi kendi seçtiği sohbete gönderir). */
export function whatsappShareHref(title: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;
}
