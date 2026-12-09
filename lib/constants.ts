// Projenin sabitleri. Sıralar ve slug'lar supabase/seed.sql ile birebir aynı olmalı.

export const DISTRICTS = [
  { slug: "adapazari", name: "Adapazarı" },
  { slug: "akyazi", name: "Akyazı" },
  { slug: "arifiye", name: "Arifiye" },
  { slug: "erenler", name: "Erenler" },
  { slug: "ferizli", name: "Ferizli" },
  { slug: "geyve", name: "Geyve" },
  { slug: "hendek", name: "Hendek" },
  { slug: "karapurcek", name: "Karapürçek" },
  { slug: "karasu", name: "Karasu" },
  { slug: "kaynarca", name: "Kaynarca" },
  { slug: "kocaali", name: "Kocaali" },
  { slug: "pamukova", name: "Pamukova" },
  { slug: "sapanca", name: "Sapanca" },
  { slug: "serdivan", name: "Serdivan" },
  { slug: "sogutlu", name: "Söğütlü" },
  { slug: "tarakli", name: "Taraklı" },
] as const;

export type DistrictSlug = (typeof DISTRICTS)[number]["slug"];

export const ALL_DISTRICTS_LABEL = "Tüm ilçeler";

export const DISTRICT_SLUGS = DISTRICTS.map((d) => d.slug) as [DistrictSlug, ...DistrictSlug[]];

const districtNameBySlug = new Map<string, string>(DISTRICTS.map((d) => [d.slug, d.name]));

export function districtName(slug: string | null | undefined): string {
  return (slug && districtNameBySlug.get(slug)) || "";
}

export function isDistrictSlug(value: unknown): value is DistrictSlug {
  return typeof value === "string" && districtNameBySlug.has(value);
}

// ---- Kurum türleri ----
export const INSTITUTION_TYPES = ["veteriner_klinigi", "barinak", "bakimevi"] as const;
export type InstitutionType = (typeof INSTITUTION_TYPES)[number];

export const INSTITUTION_TYPE_LABELS: Record<InstitutionType, string> = {
  veteriner_klinigi: "Veteriner kliniği",
  barinak: "Barınak",
  bakimevi: "Bakımevi",
};

/** Rehberdeki tür filtresi (`tur` query parametresi). */
export const GUIDE_TYPE_FILTERS = [
  { value: "tumu", label: "Tümü", types: [...INSTITUTION_TYPES] },
  { value: "veteriner", label: "Veteriner klinikleri", types: ["veteriner_klinigi"] },
  { value: "barinak", label: "Barınaklar ve bakımevleri", types: ["barinak", "bakimevi"] },
] as const satisfies ReadonlyArray<{
  value: string;
  label: string;
  types: readonly InstitutionType[];
}>;

export type GuideTypeFilter = (typeof GUIDE_TYPE_FILTERS)[number]["value"];

// ---- Telefon etiketi ----
export const PHONE_LABELS = ["kurum", "belediye_hatti"] as const;
export type PhoneLabel = (typeof PHONE_LABELS)[number];
export const PHONE_LABEL_LABELS: Record<PhoneLabel, string> = {
  kurum: "Kurum telefonu",
  belediye_hatti: "Belediye iletişim hattı",
};

// ---- Hayvan türleri ----
export const SPECIES = ["kedi", "kopek", "diger"] as const;
export type Species = (typeof SPECIES)[number];
export const SPECIES_LABELS: Record<Species, string> = {
  kedi: "Kedi",
  kopek: "Köpek",
  diger: "Diğer",
};

// ---- Üç durumlu alanlar (aşı, kısırlaştırma) ----
export const TRI_STATES = ["evet", "hayir", "bilinmiyor"] as const;
export type TriState = (typeof TRI_STATES)[number];
export const TRI_STATE_LABELS: Record<TriState, string> = {
  evet: "Evet",
  hayir: "Hayır",
  bilinmiyor: "Bilinmiyor",
};

// ---- Cinsiyet ----
export const ANIMAL_SEXES = ["disi", "erkek", "bilinmiyor"] as const;
export type AnimalSex = (typeof ANIMAL_SEXES)[number];
export const ANIMAL_SEX_LABELS: Record<AnimalSex, string> = {
  disi: "Dişi",
  erkek: "Erkek",
  bilinmiyor: "Bilinmiyor",
};

// ---- Klinik hesap durumu ----
export const CLINIC_STATUSES = ["pending", "approved", "rejected", "suspended"] as const;
export type ClinicStatus = (typeof CLINIC_STATUSES)[number];

// ---- İlan durumu ----
export const LISTING_STATUSES = [
  "pending",
  "needs_changes",
  "published",
  "adopted",
  "removed",
] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];
export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  pending: "İncelemede",
  needs_changes: "Düzeltme gerekli",
  published: "Yayında",
  adopted: "Sahiplendirildi",
  removed: "Yayından kaldırıldı",
};

// ---- İlan / fotoğraf sınırları ----
export const LISTINGS_PAGE_SIZE = 12;
export const MAX_PHOTOS_PER_LISTING = 6;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // sıkıştırmadan önce
export const PHOTO_MAX_EDGE_PX = 1600;
export const PHOTO_WEBP_QUALITY = 0.8;
/** İşlenmiş (küçültülmüş) fotoğrafın sunucuya gönderilebilecek en büyük boyutu. */
export const MAX_PROCESSED_PHOTO_BYTES = 1.5 * 1024 * 1024;
export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
export const LISTING_PHOTOS_BUCKET = "listing-photos";

// ---- Kayıp / bulundu ilanları (CLAUDE.md bölüm 5A) ----
export const LOST_KINDS = ["kayip", "bulundu"] as const;
export type LostKind = (typeof LOST_KINDS)[number];
export const LOST_KIND_LABELS: Record<LostKind, string> = { kayip: "Kayıp", bulundu: "Bulundu" };

export const LOST_STATUSES = ["pending", "needs_changes", "published", "resolved", "removed"] as const;
export type LostStatus = (typeof LOST_STATUSES)[number];
export const LOST_STATUS_LABELS: Record<Exclude<LostStatus, "resolved">, string> = {
  pending: "İncelemede",
  needs_changes: "Düzeltme gerekli",
  published: "Yayında",
  removed: "Yayından kaldırıldı",
};
/** Kapanan ilanın etiketi ilan türüne göre değişir. */
export const LOST_RESOLVED_LABELS: Record<LostKind, string> = { kayip: "Kavuştu", bulundu: "Sahibi bulundu" };

export const MAX_PHOTOS_PER_LOST_POST = 4;
export const LOST_PET_PHOTOS_BUCKET = "lost-pet-photos";
/** Bu kadar günden eski (ve kapanmamış) ilan "Bu ilan eski olabilir" etiketiyle soluk gösterilir. */
export const LOST_STALE_DAYS = 60;

// ---- İş ilanları: bakıcı / gezdirici (CLAUDE.md bölüm 5B) ----
export const SERVICE_KINDS = ["arayan", "veren"] as const;
export type ServiceKind = (typeof SERVICE_KINDS)[number];
/** Formdaki seçim metni. */
export const SERVICE_KIND_LABELS: Record<ServiceKind, string> = { arayan: "Hizmet arıyorum", veren: "Hizmet veriyorum" };
/** Akıştaki sekme adı. */
export const SERVICE_KIND_TABS: Record<ServiceKind, string> = { arayan: "Bakıcı arayanlar", veren: "Hizmet verenler" };
/** Kartta / detayda kısa rozet. */
export const SERVICE_KIND_BADGES: Record<ServiceKind, string> = { arayan: "Bakıcı aranıyor", veren: "Hizmet veriyor" };

export const SERVICE_TYPES = ["gezdirme", "evde_bakim", "konaklama", "diger"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];
export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  gezdirme: "Köpek gezdirme",
  evde_bakim: "Evde ziyaret/bakım",
  konaklama: "Konaklama",
  diger: "Diğer",
};
export const SERVICE_TYPE_HINTS: Record<ServiceType, string> = {
  gezdirme: "Köpeğin belirli saatlerde gezdirilmesi",
  evde_bakim: "Bakıcı, hayvan sahibinin evine gelir",
  konaklama: "Hayvan, bakıcının evinde kalır",
  diger: "Başka bir bakım hizmeti",
};
/** URL'deki (hizmet=…) değerler; alt çizgi yerine tire. */
export const SERVICE_TYPE_SLUGS: Record<ServiceType, string> = {
  gezdirme: "gezdirme",
  evde_bakim: "evde-bakim",
  konaklama: "konaklama",
  diger: "diger",
};

export const SERVICE_SPECIES = ["kedi", "kopek", "diger", "farketmez"] as const;
export type ServiceSpecies = (typeof SERVICE_SPECIES)[number];
export const SERVICE_SPECIES_LABELS: Record<ServiceSpecies, string> = {
  kedi: "Kedi",
  kopek: "Köpek",
  diger: "Diğer",
  farketmez: "Fark etmez",
};

export const SERVICE_STATUSES = ["pending", "needs_changes", "published", "closed", "removed"] as const;
export type ServiceStatus = (typeof SERVICE_STATUSES)[number];
export const SERVICE_STATUS_LABELS: Record<Exclude<ServiceStatus, "closed">, string> = {
  pending: "İncelemede",
  needs_changes: "Düzeltme gerekli",
  published: "Yayında",
  removed: "Yayından kaldırıldı",
};
/** Kapanan ilanın etiketi ilan tipine göre değişir. */
export const SERVICE_CLOSED_LABELS: Record<ServiceKind, string> = { arayan: "Tamamlandı", veren: "Kapandı" };

export const MAX_PHOTOS_PER_SERVICE_POST = 2;
export const SERVICE_PHOTOS_BUCKET = "service-photos";
/** Bu kadar günden eski (veya tarihi geçmiş) yayındaki ilan "Bu ilan eski olabilir" etiketiyle soluk gösterilir. */
export const SERVICE_STALE_DAYS = 45;
/** Tarih aralığı en fazla bu kadar gün olabilir (veritabanıyla aynı). */
export const SERVICE_MAX_RANGE_DAYS = 180;

/** Hero görseli. Dosya değişince `v`yi artır: tarayıcı ve görsel optimizasyonu önbelleği eski görseli göstermesin. */
export const HERO_IMAGE = "/images/hero.webp?v=2";
/** "Diğer" mega menüsündeki blog kartının görseli (data/demo-fotolar/menu.jpg → WebP, en uzun kenar 1200 px). */
export const MENU_IMAGE = "/images/menu.webp";
/** Hakkımızda sayfasının üst fotoğrafı (data/demo-fotolar/hakkimizda.jpg → WebP, en uzun kenar 2400 px). */
export const ABOUT_IMAGE = "/images/hakkimizda.webp";

export const SITE_NAME = "Sakarya Pati Rehberi";
