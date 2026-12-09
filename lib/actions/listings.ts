"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { LISTING_PHOTOS_BUCKET, MAX_PHOTOS_PER_LISTING, MAX_PROCESSED_PHOTO_BYTES } from "@/lib/constants";
import { photoOrderError, uploadPhotos as uploadToBucket } from "@/lib/server-photos";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";
import {
  fieldErrorsOf,
  listingSchema,
  photoOrderSchema,
  type FormState,
  type ListingInput,
} from "@/lib/validation";

/** Herkese açık sayfaları ve paneli tazele. */
function revalidateListingPages(listingId: string) {
  revalidatePath("/");
  revalidatePath("/sahiplendirme");
  revalidatePath(`/ilan/${listingId}`);
  revalidatePath("/klinik/panel");
}

/**
 * Klinik: yayındaki ilanı "sahiplendirildi" olarak işaretler.
 * Yetki ve geçiş kuralları veritabanında (RLS + listings_guard trigger'ı) zorunlu tutulur.
 */
export async function markAdoptedAction(listingId: string): Promise<FormState> {
  if (!isUuid(listingId)) return { status: "error", message: "Geçersiz ilan." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .update({ status: "adopted" })
    .eq("id", listingId)
    .eq("status", "published")
    .select("id,status")
    .maybeSingle();

  if (error || !data || data.status !== "adopted") {
    return { status: "error", message: "İlan işaretlenemedi. Sadece yayındaki ilanlar sahiplendirildi olarak işaretlenebilir." };
  }
  revalidateListingPages(listingId);
  return { status: "success", message: "İlan sahiplendirildi olarak işaretlendi. 🎉" };
}

// ---------------------------------------------------------------------------
// İlan oluşturma / düzenleme
// ---------------------------------------------------------------------------

const LISTING_FIELDS = ["title", "species", "district", "age_text", "sex", "vaccinated", "neutered", "health_notes", "description"] as const;

type Parsed =
  | { ok: true; input: ListingInput; order: string[]; files: File[] }
  | { ok: false; state: FormState };

function parseListingForm(formData: FormData): Parsed {
  const values = Object.fromEntries(LISTING_FIELDS.map((k) => [k, String(formData.get(k) ?? "")]));
  const parsed = listingSchema.safeParse(values);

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

function uploadPhotos(supabase: SupabaseClient, clinicId: string, listingId: string, files: File[]) {
  return uploadToBucket(supabase, LISTING_PHOTOS_BUCKET, `${clinicId}/${listingId}`, files);
}

async function getApprovedClinicId(supabase: SupabaseClient): Promise<string | null> {
  const { data } = await supabase.rpc("my_clinic_id");
  return typeof data === "string" ? data : null;
}

const PHOTO_ERROR = "Fotoğraflar yüklenemedi. Bağlantını kontrol edip tekrar dene; sorun sürerse başka bir fotoğraf dene.";

export async function createListingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseListingForm(formData);
  if (!parsed.ok) return parsed.state;
  const { input, order, files } = parsed;

  const supabase = await createClient();
  const clinicId = await getApprovedClinicId(supabase);
  if (!clinicId) return { status: "error", message: "İlan vermek için onaylı bir klinik hesabı gerekiyor." };

  // 1) İlan (trigger: status = pending, clinic_id ve institution_id zorunlu olarak atanır)
  const { data: listing, error } = await supabase
    .from("listings")
    .insert({ ...input, clinic_id: clinicId })
    .select("id")
    .single();
  if (error || !listing) {
    console.error("İlan eklenemedi:", error?.message);
    return { status: "error", message: "İlan kaydedilemedi. Tekrar dene.", values: Object.fromEntries(LISTING_FIELDS.map((k) => [k, String(formData.get(k) ?? "")])) };
  }

  // 2) Fotoğraflar. Bir şey ters giderse fotoğrafsız ilan kalmasın diye ilan geri silinir
  //    (klinikler ilan silemez; bu temizliği sunucu service role ile yapar).
  try {
    const paths = await uploadPhotos(supabase, clinicId, listing.id, files);
    const byIndex = new Map(paths.map((p, i) => [`n:${i}`, p]));
    const rows = order.map((token, sortOrder) => ({ listing_id: listing.id, storage_path: byIndex.get(token)!, sort_order: sortOrder }));
    const { error: photoError } = await supabase.from("listing_photos").insert(rows);
    if (photoError) {
      await supabase.storage.from(LISTING_PHOTOS_BUCKET).remove(paths);
      throw photoError;
    }
  } catch (e) {
    console.error("İlan fotoğrafları kaydedilemedi:", e instanceof Error ? e.message : e);
    await createAdminClient().from("listings").delete().eq("id", listing.id).eq("clinic_id", clinicId);
    return { status: "error", message: PHOTO_ERROR, values: Object.fromEntries(LISTING_FIELDS.map((k) => [k, String(formData.get(k) ?? "")])) };
  }

  revalidatePath("/klinik/panel");
  redirect("/klinik/panel?mesaj=ilan-gonderildi");
}

export async function updateListingAction(listingId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!isUuid(listingId)) return { status: "error", message: "Geçersiz ilan." };
  const parsed = parseListingForm(formData);
  if (!parsed.ok) return parsed.state;
  const { input, order, files } = parsed;
  const values = Object.fromEntries(LISTING_FIELDS.map((k) => [k, String(formData.get(k) ?? "")]));

  const supabase = await createClient();
  const clinicId = await getApprovedClinicId(supabase);
  if (!clinicId) return { status: "error", message: "İlan düzenlemek için onaylı bir klinik hesabı gerekiyor." };

  // RLS: sadece kendi ilanı okunur
  const { data: current } = await supabase
    .from("listings")
    .select("id,status,title,species,district,age_text,sex,vaccinated,neutered,health_notes,description,listing_photos(id,storage_path,sort_order)")
    .eq("id", listingId)
    .maybeSingle();
  if (!current) return { status: "error", message: "İlan bulunamadı." };
  if (current.status === "adopted" || current.status === "removed") {
    return { status: "error", message: "Sahiplendirilen veya yayından kaldırılan ilan düzenlenemez." };
  }

  const existing = [...current.listing_photos].sort((a, b) => a.sort_order - b.sort_order);
  const existingIds = new Set(existing.map((p) => p.id));
  const keptIds = order.filter((t) => t.startsWith("e:")).map((t) => t.slice(2));
  if (keptIds.some((id) => !existingIds.has(id))) {
    return { status: "error", message: "Fotoğraflar güncel değil. Sayfayı yenileyip tekrar dene.", values };
  }
  const removed = existing.filter((p) => !keptIds.includes(p.id));

  const textChanged = LISTING_FIELDS.some((k) => (current as Record<string, unknown>)[k] !== input[k]);
  const orderChanged = files.length > 0 || removed.length > 0 || keptIds.some((id, i) => existing[i]?.id !== id);

  if (!textChanged && !orderChanged) {
    redirect("/klinik/panel?mesaj=degisiklik-yok");
  }

  // 1) Yeni dosyaları önce yükle (veritabanına dokunmadan); hata olursa hiçbir şey değişmez.
  let newPaths: string[] = [];
  try {
    newPaths = await uploadPhotos(supabase, clinicId, listingId, files);
  } catch (e) {
    console.error("Fotoğraf yüklenemedi:", e instanceof Error ? e.message : e);
    return { status: "error", message: PHOTO_ERROR, values };
  }

  try {
    // 2) Metin alanları (değiştiyse trigger ilanı incelemeye alır)
    if (textChanged) {
      const { error } = await supabase.from("listings").update(input).eq("id", listingId);
      if (error) throw error;
    }

    // 3) Fotoğraf satırları. Veritabanı kuralları: en fazla 6, silmeden sonra en az 1.
    //    Yer varsa önce ekle; 6'ya ulaşıldıysa önce kaldırılacak birini sil.
    const pendingRemovals = [...removed];
    const insertedIds = new Map<string, string>(); // "n:i" → yeni satır id
    let count = existing.length;
    for (const [i, path] of newPaths.entries()) {
      if (count >= MAX_PHOTOS_PER_LISTING) {
        const victim = pendingRemovals.shift()!;
        const { error } = await supabase.from("listing_photos").delete().eq("id", victim.id);
        if (error) throw error;
        await supabase.storage.from(LISTING_PHOTOS_BUCKET).remove([victim.storage_path]);
        count--;
      }
      const { data, error } = await supabase
        .from("listing_photos")
        .insert({ listing_id: listingId, storage_path: path, sort_order: 100 + i })
        .select("id")
        .single();
      if (error) throw error;
      insertedIds.set(`n:${i}`, data.id);
      count++;
    }
    for (const photo of pendingRemovals) {
      const { error } = await supabase.from("listing_photos").delete().eq("id", photo.id);
      if (error) throw error;
      await supabase.storage.from(LISTING_PHOTOS_BUCKET).remove([photo.storage_path]);
    }

    // 4) Sıra (ilk = kapak)
    for (const [sortOrder, token] of order.entries()) {
      const id = token.startsWith("e:") ? token.slice(2) : insertedIds.get(token)!;
      const { error } = await supabase.from("listing_photos").update({ sort_order: sortOrder }).eq("id", id);
      if (error) throw error;
    }

    // Sadece sıra/kapak değiştiyse de yayındaki ilan tekrar incelemeye alınır (formdaki uyarıyla tutarlı).
    if (!textChanged && (current.status === "published" || current.status === "needs_changes")) {
      const { error } = await supabase.from("listings").update({ status: "pending" }).eq("id", listingId);
      if (error) throw error;
    }
  } catch (e) {
    console.error("İlan güncellenemedi:", e instanceof Error ? e.message : e);
    revalidateListingPages(listingId);
    return { status: "error", message: "Değişiklikler kaydedilemedi. Sayfayı yenileyip kontrol et.", values };
  }

  revalidateListingPages(listingId);
  redirect("/klinik/panel?mesaj=ilan-gonderildi");
}
