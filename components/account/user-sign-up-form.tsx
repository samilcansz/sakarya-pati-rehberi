"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { Field, PasswordField } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { userSignUpAction } from "@/lib/actions/auth";
import { initialFormState } from "@/lib/validation";

/** Kullanıcı kaydı: sadece e-posta + şifre + KVKK onayı (klinik bilgisi yok). */
export function UserSignUpForm() {
  const [state, action] = useActionState(userSignUpAction, initialFormState);
  const e = state.fieldErrors ?? {};

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-mint motion-safe:animate-[heart-pop_0.8s_ease-out]">
          <MailCheck className="size-8 text-forest" strokeWidth={2} aria-hidden="true" />
        </span>
        <FormAlert tone="success">{state.message}</FormAlert>
        <p className="text-sm text-ink-muted">
          E-posta gelmediyse gereksiz (spam) klasörünü kontrol et. Doğrulama bağlantısını açtıktan sonra{" "}
          <Link href="/giris/bireysel" className="font-semibold text-forest underline underline-offset-4">
            giriş yapabilirsin
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <Field
        label="E-posta"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={state.values?.email}
        error={e.email}
        hint="Doğrulama bağlantısı bu adrese gelir. E-posta adresin hiçbir yerde herkese açık gösterilmez."
        required
      />
      <PasswordField label="Şifre" name="password" autoComplete="new-password" error={e.password} hint="En az 8 karakter." required />

      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-3 rounded-2xl bg-cream p-3">
          <input
            type="checkbox"
            name="kvkk"
            aria-invalid={!!e.kvkk}
            aria-describedby={e.kvkk ? "kvkk-hata" : undefined}
            className="mt-1 size-5 shrink-0 accent-forest"
            required
          />
          <span>
            <Link href="/kvkk" target="_blank" className="font-semibold text-forest underline underline-offset-4">
              KVKK Aydınlatma Metni
              <span className="sr-only"> (yeni sekmede açılır)</span>
            </Link>
            &apos;ni okudum; hesabım için bilgilerimin işlenmesini kabul ediyorum.
          </span>
        </label>
        {e.kvkk && (
          <p id="kvkk-hata" className="px-2 text-sm font-semibold text-danger">
            {e.kvkk}
          </p>
        )}
      </div>

      <SubmitButton pendingText="Hesap oluşturuluyor…">Hesap oluştur</SubmitButton>
      <p className="text-center text-ink-muted">
        Zaten hesabın var mı?{" "}
        <Link href="/giris/bireysel" className="font-semibold text-forest underline underline-offset-4">
          Giriş yap
        </Link>
      </p>
    </form>
  );
}
