"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_PHOTOS_PER_SERVICE_POST, MAX_PROCESSED_PHOTO_BYTES, SERVICE_PHOTOS_BUCKET } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { posterHome, resolvePoster, type Portal } from "@/lib/poster";
import { photoOrderError, uploadPhotos } from "@/lib/server-photos";
import { isUuid } from "@/lib/uuid";
import {
  clinicServicePostSchema,
  fieldErrorsOf,
  optionalPhotoOrderSchemaFor,
  servicePostSchema,
  type FormState,
  type ServicePostInput,
} from "@/lib/validation";

/**
 * İş ilanı (bakıcı / gezdirici) işlemleri. Yetki ve durum kuralları veritabanında zorunludur
 * (RLS + service_posts_guard / service_photos_guard trigger'ları); burada sadece form
 * doğrulanır ve kullanıcıya anlaşılır mesaj verilir.
 */

const FIELDS = [
  "kind", "service_type", "species", "district", "title", "description",
  "schedule", "start_date", "end_date", "price_text", "contact_phone", "phone_consent", "adult_consent",
] as const;
const CONTENT_FIELDS = [
  "kind", "service_type", "species", "district", "title", "description",
  "is_flexible", "start_date", "end_date", "price_text", "contact_phone",
] as const;

const photoOrderSchema = optionalPhotoOrderSchemaFor(MAX_PHOTOS_PER_SERVICE_POST);
const PHOTO_ERROR = "Fotoğraflar yüklenemedi. Bağlantını kontrol edip tekrar dene; sorun sürerse başka bir fotoğraf dene.";

function revalidateServicePages(postId?: string) {
  revalidatePath("/is-ilanlari");
  if (postId) revalidatePath(`/is-ilanlari/${postId}`);
  revalidatePath("/hesabim");
  revalidatePath("/klinik/panel");
  revalidatePath("/yonetim", "layout");
}

const valuesOf = (formData: FormData) =>
  Object.fromEntries(FIELDS.map((k) => [k, String(formData.get(k) ?? "")])) as Record<string, string>;

/** Tabloya yazılan alanlar. Klinik ilanında kişisel telefon yoktur (kurumsal numara gösterilir). */
type ServiceRowInput = Omit<ServicePostInput, "contact_phone"> & { contact_phone: string | null };

type Parsed =
  | { ok: true; input: ServiceRowInput; order: string[]; files: File[] }
  | { ok: false; state: FormState };

function parseSchema(formData: FormData, portal: Portal) {
  const values = valuesOf(formData);
  if (portal === "klinik") return clinicServicePostSchema.safeParse({ ...values, kind: "veren" });
  return servicePostSchema.safeParse({
    ...values,
    phone_consent: formData.get("phone_consent") ?? undefined,
    adult_consent: formData.get("adult_consent") ?? undefined,
  });
}

function parseForm(formData: FormData, portal: Portal): Parsed {
  const values = valuesOf(formData);
  const parsed = parseSchema(formData, portal);

  let order: unknown = null;
  try {
    order = JSON.parse(String(formData.get("photoOrder") ?? "[]"));
  } catch {
    /* aşağıda hata verir */
  }
  const orderParsed = photoOrderSchema.safeParse(order);
  const files = formData.getAll("newPhotos").filter((f): f is File => f instanceof File && f.size > 0);

  const fieldErrors = parsed.success ? {} : fieldErrorsOf(parsed.error);
  if (!orderParsed.success) {
    fieldErrors.photos = orderParsed.error.issues[0]?.message ?? "Fotoğrafları kontrol et.";
  } else {
    const orderError = photoOrderError(orderParsed.data, files);
    if (orderError) fieldErrors.photos = orderError;
  }
  if (files.some((f) => f.size > MAX_PROCESSED_PHOTO_BYTES)) {
    fieldErrors.photos = "Fotoğraflardan biri çok büyük. Başka bir fotoğraf dene.";
  }

  if (!parsed.success || Object.keys(fieldErrors).length) {
    return { ok: false, state: { status: "error", fieldErrors, values, message: "Formda düzeltilmesi gereken alanlar var." } };
  }
  return { ok: true, input: parsed.data, order: orderParsed.data!, files };
}

async function currentUserId(supabase: SupabaseClient): Promise<string | null> {
  const { data } = await supabase.auth.getClaims();
  return (data?.claims?.sub as string | undefined) ?? null;
}

/** Veritabanı hatasını kullanıcıya anlaşılır mesaja çevirir. */
function dbMessage(message: string | undefined, fallback: string): string {
  // Hesap türü kuralları (0006_account_roles.sql) zaten anlaşılır Türkçe mesaj döner.
  if (message?.includes("Klinik hesab")) return message;
  if (message?.includes("en fazla 5 açık")) {
    return "Aynı anda en fazla 5 açık iş ilanın olabilir. Biten ilanlarını “Tamamlandı” / “Kapandı” olarak işaretleyip yeniden dene.";
  }
  if (message?.includes("Bitiş tarihi geçmiş")) return "Bitiş tarihi geçmiş olamaz.";
  if (message?.includes("en fazla 2 fotoğraf")) return "Bir iş ilanına en fazla 2 fotoğraf eklenebilir.";
  return fallback;
}

export async function createServicePostAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = valuesOf(formData);
  const who = await resolvePoster();
  if (!who.ok) return { status: "error", message: who.message, values };
  const { userId, portal } = who.poster;
  const parsed = parseForm(formData, portal);
  if (!parsed.ok) return parsed.state;
  const { input, order, files } = parsed;

  const supabase = await createClient();

  // 1) İlan (trigger: status = pending, user_id = auth.uid(), onay zamanları = now(); klinikte institution_id)
  const now = portal === "klinik" ? null : new Date().toISOString();
  const { data: post, error } = await supabase
    .from("service_posts")
    .insert({ ...input, user_id: userId, phone_consent_at: now, adult_confirmed_at: now })
    .select("id")
    .single();
  if (error || !post) {
    console.error("İş ilanı eklenemedi:", error?.message);
    return { status: "error", message: dbMessage(error?.message, "İlan kaydedilemedi. Tekrar dene."), values };
  }

  // 2) Fotoğraflar (isteğe bağlı). Bir şey ters giderse yarım ilan kalmasın diye ilan geri silinir
  //    (kullanıcılar ilan silemez; bu temizliği sunucu service role ile yapar).
  if (files.length > 0) {
    try {
      const paths = await uploadPhotos(supabase, SERVICE_PHOTOS_BUCKET, `${userId}/${post.id}`, files);
      const byIndex = new Map(paths.map((p, i) => [`n:${i}`, p]));
      const rows = order.map((token, sortOrder) => ({ post_id: post.id, storage_path: byIndex.get(token)!, sort_order: sortOrder }));
      const { error: photoError } = await supabase.from("service_photos").insert(rows);
      if (photoError) {
        await supabase.storage.from(SERVICE_PHOTOS_BUCKET).remove(paths);
        throw photoError;
      }
    } catch (e) {
      console.error("İş ilanı fotoğrafları kaydedilemedi:", e instanceof Error ? e.message : e);
      await createAdminClient().from("service_posts").delete().eq("id", post.id).eq("user_id", userId);
      return { status: "error", message: PHOTO_ERROR, values };
    }
  }

  revalidateServicePages();
  redirect(posterHome(portal, "hizmet", "ilan-gonderildi"));
}

export async function updateServicePostAction(postId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!isUuid(postId)) return { status: "error", message: "Geçersiz ilan." };
  const values = valuesOf(formData);
  const who = await resolvePoster();
  if (!who.ok) return { status: "error", message: who.message, values };
  const { userId, portal } = who.poster;
  const parsed = parseForm(formData, portal);
  if (!parsed.ok) return parsed.state;
  const { input, order, files } = parsed;

  const supabase = await createClient();

  const { data: current } = await supabase
    .from("service_posts")
    .select(`id,status,${CONTENT_FIELDS.join(",")},service_photos(id,storage_path,sort_order)`)
    .eq("id", postId)
    .eq("user_id", userId)
    .maybeSingle()
    .overrideTypes<
      Record<(typeof CONTENT_FIELDS)[number], string | boolean | null> & {
        id: string;
        status: string;
        service_photos: { id: string; storage_path: string; sort_order: number }[];
      },
      { merge: false }
    >();
  if (!current) return { status: "error", message: "İlan bulunamadı.", values };
  if (current.status === "closed" || current.status === "removed") {
    return { status: "error", message: "Kapatılan veya yayından kaldırılan ilan düzenlenemez.", values };
  }

  const existing = [...current.service_photos].sort((a, b) => a.sort_order - b.sort_order);
  const existingIds = new Set(existing.map((p) => p.id));
  const keptIds = order.filter((t) => t.startsWith("e:")).map((t) => t.slice(2));
  if (keptIds.some((id) => !existingIds.has(id))) {
    return { status: "error", message: "Fotoğraflar güncel değil. Sayfayı yenileyip tekrar dene.", values };
  }
  const removed = existing.filter((p) => !keptIds.includes(p.id));

  const textChanged = CONTENT_FIELDS.some((k) => current[k] !== input[k]);
  const orderChanged = files.length > 0 || removed.length > 0 || keptIds.some((id, i) => existing[i]?.id !== id);
  if (!textChanged && !orderChanged) redirect(posterHome(portal, "hizmet", "degisiklik-yok"));

  // 1) Yeni dosyaları önce yükle (veritabanına dokunmadan); hata olursa hiçbir şey değişmez.
  let newPaths: string[] = [];
  try {
    newPaths = await uploadPhotos(supabase, SERVICE_PHOTOS_BUCKET, `${userId}/${postId}`, files);
  } catch (e) {
    console.error("Fotoğraf yüklenemedi:", e instanceof Error ? e.message : e);
    return { status: "error", message: PHOTO_ERROR, values };
  }

  try {
    // 2) Metin alanları (değiştiyse trigger ilanı incelemeye alır; numara değiştiyse onay zamanı yenilenir)
    if (textChanged) {
      const { error } = await supabase
        .from("service_posts")
        .update({ ...input, phone_consent_at: portal === "klinik" ? null : new Date().toISOString() })
        .eq("id", postId);
      if (error) throw error;
    }

    // 3) Fotoğraf satırları: önce kaldırılanlar (en az sınırı yok), sonra yeniler (en fazla 2).
    for (const photo of removed) {
      const { error } = await supabase.from("service_photos").delete().eq("id", photo.id);
      if (error) throw error;
      await supabase.storage.from(SERVICE_PHOTOS_BUCKET).remove([photo.storage_path]);
    }
    const insertedIds = new Map<string, string>();
    for (const [i, path] of newPaths.entries()) {
      const { data, error } = await supabase
        .from("service_photos")
        .insert({ post_id: postId, storage_path: path, sort_order: 100 + i })
        .select("id")
        .single();
      if (error) throw error;
      insertedIds.set(`n:${i}`, data.id);
    }

    // 4) Sıra (ilk = kapak)
    for (const [sortOrder, token] of order.entries()) {
      const id = token.startsWith("e:") ? token.slice(2) : insertedIds.get(token)!;
      const { error } = await supabase.from("service_photos").update({ sort_order: sortOrder }).eq("id", id);
      if (error) throw error;
    }

    // Sadece sıra/kapak değiştiyse de yayındaki ilan tekrar incelemeye alınır (formdaki uyarıyla tutarlı).
    if (!textChanged && (current.status === "published" || current.status === "needs_changes")) {
      const { error } = await supabase.from("service_posts").update({ status: "pending" }).eq("id", postId);
      if (error) throw error;
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e);
    console.error("İş ilanı güncellenemedi:", message);
    revalidateServicePages(postId);
    return { status: "error", message: dbMessage(message, "Değişiklikler kaydedilemedi. Sayfayı yenileyip kontrol et."), values };
  }

  revalidateServicePages(postId);
  redirect(posterHome(portal, "hizmet", "ilan-gonderildi"));
}

/** İlan sahibi yayındaki ilanı kapatır: "Tamamlandı" / "Kapandı". Telefon numarası silinir. */
export async function closeServicePostAction(postId: string): Promise<FormState> {
  if (!isUuid(postId)) return { status: "error", message: "Geçersiz ilan." };
  const supabase = await createClient();
  const userId = await currentUserId(supabase);
  if (!userId) return { status: "error", message: "Giriş yapmalısın." };

  const { data, error } = await supabase
    .from("service_posts")
    .update({ status: "closed" })
    .eq("id", postId)
    .eq("user_id", userId)
    .eq("status", "published")
    .select("id,status")
    .maybeSingle();
  if (error || !data || data.status !== "closed") {
    return { status: "error", message: "İlan kapatılamadı. Sadece yayındaki ilanlar kapatılabilir." };
  }
  revalidateServicePages(postId);
  return { status: "success", message: "İlan kapatıldı." };
}
