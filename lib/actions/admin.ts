"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";
import { fieldErrorsOf, institutionSchema, reviewNoteSchema, type FormState } from "@/lib/validation";

/** Her yazma işleminde sunucuda tekrar is_admin() kontrolü. */
async function adminClient() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  if (data !== true) throw new Error("Yetkisiz");
  return supabase;
}

const fail = (message: string): FormState => ({ status: "error", message });
const done = (message: string): FormState => ({ status: "success", message });

function revalidatePublic(listingId?: string) {
  revalidatePath("/");
  revalidatePath("/rehber");
  revalidatePath("/sahiplendirme");
  if (listingId) revalidatePath(`/ilan/${listingId}`);
  revalidatePath("/yonetim", "layout");
  revalidatePath("/klinik/panel");
}

function parseNote(formData: FormData): { ok: true; note: string } | { ok: false; state: FormState } {
  const parsed = reviewNoteSchema.safeParse(String(formData.get("note") ?? ""));
  if (!parsed.success) {
    return { ok: false, state: { status: "error", fieldErrors: { note: parsed.error.issues[0].message } } };
  }
  return { ok: true, note: parsed.data };
}

// ---------------------------------------------------------------------------
// Başvurular
// ---------------------------------------------------------------------------

export async function approveClinicAction(clinicId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!isUuid(clinicId)) return fail("Geçersiz başvuru.");
  const institutionId = String(formData.get("institutionId") ?? "");
  if (!isUuid(institutionId)) {
    return { status: "error", fieldErrors: { institutionId: "Bağlanacak kurumu seç." } };
  }
  const supabase = await adminClient();
  const { error } = await supabase
    .from("clinic_accounts")
    .update({ status: "approved", institution_id: institutionId, review_note: null })
    .eq("id", clinicId);
  if (error) return fail(`Onaylanamadı: ${error.message}`);
  revalidatePublic();
  return done("Başvuru onaylandı.");
}

async function setClinicStatus(clinicId: string, status: "rejected" | "suspended", formData: FormData): Promise<FormState> {
  if (!isUuid(clinicId)) return fail("Geçersiz başvuru.");
  const note = parseNote(formData);
  if (!note.ok) return note.state;
  const supabase = await adminClient();
  const { error } = await supabase.from("clinic_accounts").update({ status, review_note: note.note }).eq("id", clinicId);
  if (error) return fail(`Kaydedilemedi: ${error.message}`);
  revalidatePublic();
  return done(status === "rejected" ? "Başvuru reddedildi." : "Hesap askıya alındı.");
}

export async function rejectClinicAction(clinicId: string, _prev: FormState, formData: FormData) {
  return setClinicStatus(clinicId, "rejected", formData);
}

export async function suspendClinicAction(clinicId: string, _prev: FormState, formData: FormData) {
  return setClinicStatus(clinicId, "suspended", formData);
}

// ---------------------------------------------------------------------------
// İlanlar
// ---------------------------------------------------------------------------

export async function approveListingAction(listingId: string): Promise<FormState> {
  if (!isUuid(listingId)) return fail("Geçersiz ilan.");
  const supabase = await adminClient();
  const { error } = await supabase.from("listings").update({ status: "published" }).eq("id", listingId).eq("status", "pending");
  if (error) return fail(`Onaylanamadı: ${error.message}`);
  revalidatePublic(listingId);
  return done("İlan yayında. 🐾");
}

async function setListingWithNote(listingId: string, status: "needs_changes" | "removed", formData: FormData): Promise<FormState> {
  if (!isUuid(listingId)) return fail("Geçersiz ilan.");
  const note = parseNote(formData);
  if (!note.ok) return note.state;
  const supabase = await adminClient();
  const { error } = await supabase.from("listings").update({ status, review_note: note.note }).eq("id", listingId);
  if (error) return fail(`Kaydedilemedi: ${error.message}`);
  revalidatePublic(listingId);
  return done(status === "needs_changes" ? "Düzeltme istendi." : "İlan yayından kaldırıldı.");
}

export async function requestChangesAction(listingId: string, _prev: FormState, formData: FormData) {
  return setListingWithNote(listingId, "needs_changes", formData);
}

export async function removeListingAction(listingId: string, _prev: FormState, formData: FormData) {
  return setListingWithNote(listingId, "removed", formData);
}

export async function setSampleAction(listingId: string, isSample: boolean): Promise<FormState> {
  if (!isUuid(listingId)) return fail("Geçersiz ilan.");
  const supabase = await adminClient();
  const { error } = await supabase.from("listings").update({ is_sample: isSample }).eq("id", listingId);
  if (error) return fail(`Kaydedilemedi: ${error.message}`);
  revalidatePublic(listingId);
  return done(isSample ? "“Örnek ilan” olarak işaretlendi." : "“Örnek ilan” işareti kaldırıldı.");
}

// ---------------------------------------------------------------------------
// Kayıp / bulundu ilanları
// ---------------------------------------------------------------------------

function revalidateLost(postId: string) {
  revalidatePath("/kayip-ilanlari");
  revalidatePath(`/kayip-ilanlari/${postId}`);
  revalidatePath("/hesabim");
  revalidatePath("/yonetim", "layout");
}

export async function approveLostPostAction(postId: string): Promise<FormState> {
  if (!isUuid(postId)) return fail("Geçersiz ilan.");
  const supabase = await adminClient();
  const { error } = await supabase.from("lost_pet_posts").update({ status: "published" }).eq("id", postId).eq("status", "pending");
  if (error) return fail(`Onaylanamadı: ${error.message}`);
  revalidateLost(postId);
  return done("İlan yayında. 🐾");
}

async function setLostPostWithNote(postId: string, status: "needs_changes" | "removed", formData: FormData): Promise<FormState> {
  if (!isUuid(postId)) return fail("Geçersiz ilan.");
  const note = parseNote(formData);
  if (!note.ok) return note.state;
  const supabase = await adminClient();
  const { error } = await supabase.from("lost_pet_posts").update({ status, review_note: note.note }).eq("id", postId);
  if (error) return fail(`Kaydedilemedi: ${error.message}`);
  revalidateLost(postId);
  return done(status === "needs_changes" ? "Düzeltme istendi." : "İlan yayından kaldırıldı.");
}

export async function requestLostChangesAction(postId: string, _prev: FormState, formData: FormData) {
  return setLostPostWithNote(postId, "needs_changes", formData);
}

export async function removeLostPostAction(postId: string, _prev: FormState, formData: FormData) {
  return setLostPostWithNote(postId, "removed", formData);
}

// ---------------------------------------------------------------------------
// İş ilanları (bakıcı / gezdirici)
// ---------------------------------------------------------------------------

function revalidateService(postId: string) {
  revalidatePath("/is-ilanlari");
  revalidatePath(`/is-ilanlari/${postId}`);
  revalidatePath("/hesabim");
  revalidatePath("/yonetim", "layout");
}

export async function approveServicePostAction(postId: string): Promise<FormState> {
  if (!isUuid(postId)) return fail("Geçersiz ilan.");
  const supabase = await adminClient();
  const { error } = await supabase.from("service_posts").update({ status: "published" }).eq("id", postId).eq("status", "pending");
  if (error) return fail(`Onaylanamadı: ${error.message}`);
  revalidateService(postId);
  return done("İlan yayında. 🐾");
}

async function setServicePostWithNote(postId: string, status: "needs_changes" | "removed", formData: FormData): Promise<FormState> {
  if (!isUuid(postId)) return fail("Geçersiz ilan.");
  const note = parseNote(formData);
  if (!note.ok) return note.state;
  const supabase = await adminClient();
  const { error } = await supabase.from("service_posts").update({ status, review_note: note.note }).eq("id", postId);
  if (error) return fail(`Kaydedilemedi: ${error.message}`);
  revalidateService(postId);
  return done(status === "needs_changes" ? "Düzeltme istendi." : "İlan yayından kaldırıldı.");
}

export async function requestServiceChangesAction(postId: string, _prev: FormState, formData: FormData) {
  return setServicePostWithNote(postId, "needs_changes", formData);
}

export async function removeServicePostAction(postId: string, _prev: FormState, formData: FormData) {
  return setServicePostWithNote(postId, "removed", formData);
}

// ---------------------------------------------------------------------------
// Kurumlar
// ---------------------------------------------------------------------------

const INSTITUTION_FIELDS = [
  "name", "type", "district", "address", "lat", "lng", "phone", "phone_label",
  "hours", "acceptance_notes", "website", "source_url", "show_in_directory", "last_checked_at",
] as const;

/**
 * Kurum ekler veya günceller. `forApplication` verilirse (başvuru ekranından "Yeni kurum kaydı oluştur")
 * kurum oluşturulduktan sonra başvuru bu kuruma bağlanarak onaylanır.
 */
export async function saveInstitutionAction(
  ctx: { id: string | null; forApplication: string | null },
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = Object.fromEntries(INSTITUTION_FIELDS.map((k) => [k, String(formData.get(k) ?? "")]));
  const parsed = institutionSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values, message: "Formda düzeltilmesi gereken alanlar var." };
  }
  if (ctx.id && !isUuid(ctx.id)) return fail("Geçersiz kurum.");
  if (ctx.forApplication && !isUuid(ctx.forApplication)) return fail("Geçersiz başvuru.");

  const supabase = await adminClient();
  let institutionId = ctx.id;
  if (ctx.id) {
    const { error } = await supabase.from("institutions").update(parsed.data).eq("id", ctx.id);
    if (error) return { ...fail(`Kaydedilemedi: ${error.message}`), values };
  } else {
    const { data, error } = await supabase.from("institutions").insert(parsed.data).select("id").single();
    if (error || !data) return { ...fail(`Kaydedilemedi: ${error?.message}`), values };
    institutionId = data.id;
  }

  if (ctx.forApplication) {
    const { error } = await supabase
      .from("clinic_accounts")
      .update({ status: "approved", institution_id: institutionId, review_note: null })
      .eq("id", ctx.forApplication);
    if (error) return { ...fail(`Kurum kaydedildi ama başvuru onaylanamadı: ${error.message}`), values };
    revalidatePublic();
    redirect("/yonetim/basvurular?mesaj=onaylandi");
  }

  revalidatePublic();
  redirect("/yonetim/kurumlar?mesaj=kaydedildi");
}

export async function setInstitutionActiveAction(institutionId: string, active: boolean): Promise<FormState> {
  if (!isUuid(institutionId)) return fail("Geçersiz kurum.");
  const supabase = await adminClient();
  const { error } = await supabase.from("institutions").update({ is_active: active }).eq("id", institutionId);
  if (error) return fail(`Kaydedilemedi: ${error.message}`);
  revalidatePublic();
  return done(active ? "Kurum rehberde tekrar görünüyor." : "Kurum pasifleştirildi; rehberde görünmüyor.");
}
