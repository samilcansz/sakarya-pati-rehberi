"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { destinationAfterSignIn } from "@/lib/portal";
import { siteUrl } from "@/lib/site";
import {
  emailOnlySchema,
  fieldErrorsOf,
  newPasswordSchema,
  safeNextPath,
  signInSchema,
  signUpSchema,
  userSignUpSchema,
  type FormState,
} from "@/lib/validation";

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "");

/** Bir e-posta tek hesap türüne sahiptir (CLAUDE.md 5C). */
const EMAIL_TAKEN = "Bu e-postayla zaten bir hesap var, giriş yapın.";

/**
 * E-posta doğrulaması açıkken Supabase, kayıtlı bir adres için hata yerine kimliği (identities)
 * boş bir kullanıcı döndürür; bu, adresin zaten kullanıldığını gösterir.
 */
const isExistingAccount = (user: { identities?: unknown[] | null } | null) =>
  !!user && Array.isArray(user.identities) && user.identities.length === 0;

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    email: text(formData, "email"),
    clinicName: text(formData, "clinicName"),
    district: text(formData, "district"),
    phone: text(formData, "phone"),
  };
  const parsed = signUpSchema.safeParse({
    ...values,
    password: text(formData, "password"),
    kvkk: formData.get("kvkk") ?? undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const { email, password, clinicName, district, phone } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=/klinik/panel`,
      // Başvuru satırını veritabanındaki kayıt trigger'ı bu alanlardan oluşturur (status her zaman pending).
      data: { applied_name: clinicName, applied_district: district, applied_phone: phone, contact_email: email },
    },
  });

  if (error) {
    const message =
      error.code === "weak_password"
        ? "Şifre çok zayıf. Harf ve rakam içeren daha uzun bir şifre seç."
        : error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit"
          ? "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene."
          : error.code === "email_address_invalid"
            ? "Bu e-posta adresi kabul edilmedi. Başka bir adres dene."
            : error.code === "user_already_exists"
              ? EMAIL_TAKEN
              : "Başvuru gönderilemedi. Bilgileri kontrol edip tekrar dene.";
    return { status: "error", message, values };
  }
  if (isExistingAccount(data.user)) return { status: "error", message: EMAIL_TAKEN, values };

  return {
    status: "success",
    message:
      "Başvurun alındı. E-posta adresini doğruladıktan sonra yönetici bilgilerini kurumsal kaynaklardan kontrol edip hesabını onaylayacak.",
  };
}

/**
 * Kullanıcı kaydı (kayıp/bulundu ilanı vermek için). Klinik metadata'sı GÖNDERİLMEZ;
 * böylece handle_new_clinic_user trigger'ı bu hesabı atlar, klinik başvurusu oluşmaz.
 */
export async function userSignUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = userSignUpSchema.safeParse({
    ...values,
    password: text(formData, "password"),
    kvkk: formData.get("kvkk") ?? undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { emailRedirectTo: `${siteUrl()}/auth/confirm?next=/hesabim` },
  });

  if (error) {
    const message =
      error.code === "weak_password"
        ? "Şifre çok zayıf. Harf ve rakam içeren daha uzun bir şifre seç."
        : error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit"
          ? "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene."
          : error.code === "email_address_invalid"
            ? "Bu e-posta adresi kabul edilmedi. Başka bir adres dene."
            : error.code === "user_already_exists"
              ? EMAIL_TAKEN
              : "Hesap oluşturulamadı. Bilgileri kontrol edip tekrar dene.";
    return { status: "error", message, values };
  }
  if (isExistingAccount(data.user)) return { status: "error", message: EMAIL_TAKEN, values };

  return {
    status: "success",
    message: "Hesabın oluşturuldu. E-posta adresine gelen bağlantıyla hesabını doğruladıktan sonra giriş yapabilirsin.",
  };
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = signInSchema.safeParse({ ...values, password: text(formData, "password") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    const message =
      error.code === "email_not_confirmed"
        ? "E-posta adresin henüz doğrulanmadı. Gelen kutunu (ve gereksiz klasörünü) kontrol et."
        : error.code === "over_request_rate_limit"
          ? "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene."
          : "E-posta veya şifre hatalı.";
    return { status: "error", message, values };
  }

  // Hangi portaldan girildiğine değil hesap türüne göre yönlendir (CLAUDE.md 5C):
  // klinik bireysel portaldan girse de paneline gider, tersi de geçerli.
  const [clinicRes, adminRes] = await Promise.all([
    supabase.from("clinic_accounts").select("id").eq("user_id", data.user.id).maybeSingle(),
    supabase.rpc("is_admin"),
  ]);
  const next = safeNextPath(formData.get("next"), "");
  redirect(
    destinationAfterSignIn({ portal: clinicRes.data ? "klinik" : "bireysel", isAdmin: adminRes.data === true }, next || null),
  );
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordResetAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = emailOnlySchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/klinik/yeni-sifre`,
  });
  if (error && (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit")) {
    return { status: "error", message: "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.", values };
  }
  // Hesap var mı yok mu belli etmemek için her durumda aynı mesaj.
  return {
    status: "success",
    message: "Bu adrese kayıtlı bir hesap varsa şifre yenileme bağlantısı gönderdik. Gelen kutunu kontrol et.",
  };
}

export async function updatePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({
    password: text(formData, "password"),
    passwordConfirm: text(formData, "passwordConfirm"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const message =
      error.code === "same_password"
        ? "Yeni şifre eskisiyle aynı olamaz."
        : error.code === "weak_password"
          ? "Şifre çok zayıf. Daha uzun bir şifre seç."
          : "Şifre güncellenemedi. Bağlantının süresi dolmuş olabilir; yeniden şifre sıfırlama iste.";
    return { status: "error", message };
  }
  // Hesap türüne göre kendi sayfasına dön.
  const { data: user } = await supabase.auth.getUser();
  const { data: clinicRow } = user.user
    ? await supabase.from("clinic_accounts").select("id").eq("user_id", user.user.id).maybeSingle()
    : { data: null };
  redirect(clinicRow ? "/klinik/panel?mesaj=sifre-guncellendi" : "/hesabim?mesaj=sifre-guncellendi");
}
