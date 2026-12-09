import { z } from "zod";
import {
  ANIMAL_SEXES,
  DISTRICT_SLUGS,
  INSTITUTION_TYPES,
  LOST_KINDS,
  MAX_PHOTOS_PER_LISTING,
  PHONE_LABELS,
  SERVICE_KINDS,
  SERVICE_MAX_RANGE_DAYS,
  SERVICE_SPECIES,
  SERVICE_TYPES,
  SPECIES,
  TRI_STATES,
} from "@/lib/constants";
import { toE164 } from "@/lib/phone";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: "Geçerli bir e-posta adresi gir." }));

const password = z
  .string()
  .min(8, { message: "Şifre en az 8 karakter olmalı." })
  .max(72, { message: "Şifre en fazla 72 karakter olabilir." });

/** Kurumsal telefon: +90 ile başlayan 10 haneli numara (sabit hat veya cep). */
export const clinicPhone = z.string().transform((value, ctx) => {
  const e164 = toE164(value);
  if (!e164 || !/^\+90\d{10}$/.test(e164)) {
    ctx.addIssue({ code: "custom", message: "Geçerli bir telefon numarası gir (ör. 0264 123 45 67)." });
    return z.NEVER;
  }
  return e164;
});

export const signUpSchema = z.object({
  email,
  password,
  clinicName: z
    .string()
    .trim()
    .min(2, { message: "Klinik adını yaz." })
    .max(120, { message: "Klinik adı en fazla 120 karakter olabilir." }),
  district: z.enum(DISTRICT_SLUGS, { message: "İlçe seç." }),
  phone: clinicPhone,
  kvkk: z.literal("on", { message: "Devam etmek için aydınlatma metnini onaylaman gerekiyor." }),
});

/** Kullanıcı kaydı (kayıp/bulundu ilanı vermek için). Klinik bilgisi istenmez. */
export const userSignUpSchema = z.object({
  email,
  password,
  kvkk: z.literal("on", { message: "Devam etmek için aydınlatma metnini onaylaman gerekiyor." }),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, { message: "Şifreni yaz." }),
});

export const emailOnlySchema = z.object({ email });

/** Boş metni null yapar (isteğe bağlı alanlar). */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, { message })
    .transform((v) => (v === "" ? null : v));

export const listingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, { message: "Ad veya kısa başlık yaz (en az 2 karakter)." })
    .max(80, { message: "Başlık en fazla 80 karakter olabilir." }),
  species: z.enum(SPECIES, { message: "Tür seç." }),
  district: z.enum(DISTRICT_SLUGS, { message: "İlçe seç." }),
  age_text: optionalText(40, "Yaş en fazla 40 karakter olabilir."),
  sex: z.enum(ANIMAL_SEXES, { message: "Cinsiyet seç." }),
  vaccinated: z.enum(TRI_STATES, { message: "Aşı durumunu seç." }),
  neutered: z.enum(TRI_STATES, { message: "Kısırlaştırma durumunu seç." }),
  health_notes: optionalText(1000, "Sağlık notları en fazla 1000 karakter olabilir."),
  description: z
    .string()
    .trim()
    .min(20, { message: "Açıklama en az 20 karakter olmalı." })
    .max(2000, { message: "Açıklama en fazla 2000 karakter olabilir." }),
});
export type ListingInput = z.infer<typeof listingSchema>;

/** Fotoğraf sırası: "e:<mevcut foto id>" veya "n:<yeni dosya sırası>". İlk öğe kapak. */
export const photoOrderSchemaFor = (max: number) =>
  z
    .array(z.string().regex(/^(e:[0-9a-f-]{36}|n:\d{1,2})$/))
    .min(1, { message: "En az 1 fotoğraf ekle." })
    .max(max, { message: `En fazla ${max} fotoğraf ekleyebilirsin.` });
export const photoOrderSchema = photoOrderSchemaFor(MAX_PHOTOS_PER_LISTING);
/** Fotoğrafın isteğe bağlı olduğu ilanlar (iş ilanları): 0..max. */
export const optionalPhotoOrderSchemaFor = (max: number) =>
  z
    .array(z.string().regex(/^(e:[0-9a-f-]{36}|n:\d{1,2})$/))
    .max(max, { message: `En fazla ${max} fotoğraf ekleyebilirsin.` });

/** Türkiye saatine göre bugün (YYYY-MM-DD). */
export function todayInIstanbul(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

/** İlanda herkese açık gösterilecek iletişim telefonu (kayıp ve iş ilanları). */
const contactPhone = z.string().transform((value, ctx) => {
  const e164 = toE164(value);
  if (!e164 || !/^\+90\d{10}$/.test(e164)) {
    ctx.addIssue({ code: "custom", message: "Geçerli bir telefon numarası gir (ör. 0532 123 45 67)." });
    return z.NEVER;
  }
  return e164;
});

/** Kayıp / bulundu ilanı (CLAUDE.md bölüm 5A). */
export const lostPostSchema = z.object({
  kind: z.enum(LOST_KINDS, { message: "İlan türünü seç: Kayıp veya Bulundu." }),
  species: z.enum(SPECIES, { message: "Hayvan türünü seç." }),
  pet_name: optionalText(40, "Ad en fazla 40 karakter olabilir."),
  district: z.enum(DISTRICT_SLUGS, { message: "İlçe seç." }),
  neighborhood: z
    .string()
    .trim()
    .max(80, { message: "Mahalle veya semt en fazla 80 karakter olabilir. Açık adres yazma." })
    .refine((v) => v === "" || v.length >= 2, { message: "Mahalle veya semt adını yaz (ya da boş bırak)." })
    .transform((v) => (v === "" ? null : v)),
  event_date: z.iso
    .date({ message: "Tarihi seç." })
    .refine((d) => d <= todayInIstanbul(), { message: "Tarih ileri bir gün olamaz." })
    .refine((d) => d >= "2000-01-01", { message: "Geçerli bir tarih seç." }),
  distinguishing_marks: z
    .string()
    .trim()
    .min(3, { message: "Belirgin özelliklerini yaz (renk, tasma, çip vb.)." })
    .max(500, { message: "Belirgin özellikler en fazla 500 karakter olabilir." }),
  description: z
    .string()
    .trim()
    .min(20, { message: "Açıklama en az 20 karakter olmalı." })
    .max(2000, { message: "Açıklama en fazla 2000 karakter olabilir." }),
  contact_phone: contactPhone,
  phone_consent: z.literal("on", { message: "İlanın yayımlanması için telefon onayını işaretlemen gerekiyor." }),
});
export type LostPostInput = z.infer<typeof lostPostSchema>;

/**
 * Onaylı klinik formu (CLAUDE.md 5C): tip sadece "Bulundu"; kişisel telefon ve onay yok,
 * ilanda kliniğin kurumsal numarası gösterilir.
 */
export const clinicLostPostSchema = lostPostSchema
  .omit({ contact_phone: true, phone_consent: true })
  .extend({ kind: z.literal("bulundu", { message: "Klinik hesabıyla yalnızca “Bulundu” ilanı verilebilir." }) })
  .transform((v) => ({ ...v, contact_phone: null }));

const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** İş ilanı (bakıcı / gezdirici; CLAUDE.md bölüm 5B). Zaman: tarih aralığı veya "düzenli / esnek". */
const servicePostFields = z
  .object({
    kind: z.enum(SERVICE_KINDS, { message: "İlan tipini seç: Hizmet arıyorum veya Hizmet veriyorum." }),
    service_type: z.enum(SERVICE_TYPES, { message: "Hizmet türünü seç." }),
    species: z.enum(SERVICE_SPECIES, { message: "Hayvan türünü seç." }),
    district: z.enum(DISTRICT_SLUGS, { message: "İlçe seç." }),
    title: z
      .string()
      .trim()
      .min(5, { message: "Kısa bir başlık yaz (en az 5 karakter)." })
      .max(80, { message: "Başlık en fazla 80 karakter olabilir." }),
    description: z
      .string()
      .trim()
      .min(20, { message: "Açıklama en az 20 karakter olmalı." })
      .max(2000, { message: "Açıklama en fazla 2000 karakter olabilir." }),
    schedule: z.enum(["tarih", "esnek"], { message: "Zamanı seç: tarih aralığı veya düzenli / esnek." }),
    start_date: z.string().trim(),
    end_date: z.string().trim(),
    price_text: optionalText(60, "Ücret en fazla 60 karakter olabilir."),
    contact_phone: contactPhone,
    phone_consent: z.literal("on", { message: "İlanın yayımlanması için telefon onayını işaretlemen gerekiyor." }),
    adult_consent: z.literal("on", { message: "18 yaşından küçüklerin ilan vermemesi gerekiyor; onay kutusunu işaretle." }),
  });

type ScheduleFields = { schedule: "tarih" | "esnek"; start_date: string; end_date: string };

/** Tarih aralığı kuralları (bireysel ve klinik formu için ortak). */
function refineSchedule(v: ScheduleFields, ctx: z.RefinementCtx) {
  if (v.schedule !== "tarih") return;
  const isoDate = z.iso.date();
  const start = isoDate.safeParse(v.start_date).success ? v.start_date : null;
  const end = isoDate.safeParse(v.end_date).success ? v.end_date : null;
  if (!start) ctx.addIssue({ code: "custom", path: ["start_date"], message: "Başlangıç tarihini seç." });
  if (!end) ctx.addIssue({ code: "custom", path: ["end_date"], message: "Bitiş tarihini seç." });
  if (!start || !end) return;
  if (end < start) ctx.addIssue({ code: "custom", path: ["end_date"], message: "Bitiş tarihi başlangıçtan önce olamaz." });
  else if (daysBetween(start, end) > SERVICE_MAX_RANGE_DAYS)
    ctx.addIssue({ code: "custom", path: ["end_date"], message: `Tarih aralığı en fazla ${SERVICE_MAX_RANGE_DAYS} gün olabilir.` });
  if (end < todayInIstanbul()) ctx.addIssue({ code: "custom", path: ["end_date"], message: "Bitiş tarihi geçmiş olamaz." });
  if (start < "2000-01-01") ctx.addIssue({ code: "custom", path: ["start_date"], message: "Geçerli bir tarih seç." });
}

function toScheduleColumns<T extends ScheduleFields>({ schedule, start_date, end_date, ...rest }: T) {
  const flexible = schedule === "esnek";
  return { ...rest, is_flexible: flexible, start_date: flexible ? null : start_date, end_date: flexible ? null : end_date };
}

export const servicePostSchema = servicePostFields
  .superRefine(refineSchedule)
  .transform(({ phone_consent, adult_consent, ...rest }) => {
    void phone_consent;
    void adult_consent;
    return toScheduleColumns(rest);
  });
export type ServicePostInput = z.infer<typeof servicePostSchema>;

/**
 * Onaylı klinik formu (CLAUDE.md 5C): tip sadece "Hizmet veriyorum"; kişisel telefon,
 * telefon onayı ve 18 yaş beyanı yok (kliniğin kurumsal numarası gösterilir).
 */
export const clinicServicePostSchema = servicePostFields
  .omit({ contact_phone: true, phone_consent: true, adult_consent: true })
  .extend({ kind: z.literal("veren", { message: "Klinik hesabıyla yalnızca “Hizmet veriyorum” ilanı verilebilir." }) })
  .superRefine(refineSchedule)
  .transform((v) => ({ ...toScheduleColumns(v), contact_phone: null }));

/** "40,7812" veya "40.7812" → sayı; boş → null. */
const optionalCoordinate = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v.replace(",", "."));
      if (!Number.isFinite(n) || n < min || n > max) {
        ctx.addIssue({ code: "custom", message: `${label} ${min} ile ${max} arasında bir sayı olmalı.` });
        return z.NEVER;
      }
      return n;
    });

/** Boş → null; doluysa http(s) adresi olmalı. */
const optionalUrl = (message: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .pipe(z.url({ protocol: /^https?$/, message }).max(500, { message: "Bağlantı en fazla 500 karakter olabilir." }).nullable());

export const institutionSchema = z
  .object({
    name: z.string().trim().min(2, { message: "Kurum adını yaz." }).max(200, { message: "Ad en fazla 200 karakter olabilir." }),
    type: z.enum(INSTITUTION_TYPES, { message: "Tür seç." }),
    district: z.enum(DISTRICT_SLUGS, { message: "İlçe seç." }),
    address: optionalText(300, "Adres en fazla 300 karakter olabilir."),
    lat: optionalCoordinate(-90, 90, "Enlem"),
    lng: optionalCoordinate(-180, 180, "Boylam"),
    phone: z.string().transform((v, ctx) => {
      if (v.trim() === "") return null;
      const e164 = toE164(v);
      if (!e164) {
        ctx.addIssue({ code: "custom", message: "Geçerli bir telefon numarası gir (ör. 0264 123 45 67 veya 444 54 54)." });
        return z.NEVER;
      }
      return e164;
    }),
    phone_label: z.enum(PHONE_LABELS, { message: "Telefon etiketi seç." }),
    hours: optionalText(300, "Çalışma saatleri en fazla 300 karakter olabilir."),
    acceptance_notes: optionalText(1000, "Kabul koşulları en fazla 1000 karakter olabilir."),
    website: optionalUrl("Web sitesi http:// veya https:// ile başlamalı."),
    source_url: optionalUrl("Kaynak bağlantısı http:// veya https:// ile başlamalı."),
    // Onay kutusu: işaretliyse "on" gelir, değilse hiç gelmez ("").
    show_in_directory: z.string().transform((v) => v === "on" || v === "true"),
    last_checked_at: z.iso.date({ message: "Son kontrol tarihini seç." }).refine((d) => d <= new Date().toISOString().slice(0, 10), {
      message: "Son kontrol tarihi ileri bir tarih olamaz.",
    }),
  })
  .refine((v) => (v.lat === null) === (v.lng === null), {
    message: "Enlem ve boylamı birlikte gir (ya da ikisini de boş bırak).",
    path: ["lat"],
  });
export type InstitutionInput = z.infer<typeof institutionSchema>;

export const reviewNoteSchema = z
  .string()
  .trim()
  .min(3, { message: "Gerekçe yaz (en az 3 karakter)." })
  .max(1000, { message: "Gerekçe en fazla 1000 karakter olabilir." });

export const newPasswordSchema = z
  .object({ password, passwordConfirm: z.string() })
  .refine((v) => v.password === v.passwordConfirm, {
    message: "Şifreler aynı değil.",
    path: ["passwordConfirm"],
  });

/** Form durumları (useActionState). Şifre asla geri döndürülmez. */
export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };

export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Yalnızca site içi göreli yollar (açık yönlendirme açığına karşı). */
export function safeNextPath(value: unknown, fallback = "/klinik/panel"): string {
  return typeof value === "string" && /^\/(?![/\\])[\w\-./?=&%]*$/.test(value) ? value : fallback;
}
