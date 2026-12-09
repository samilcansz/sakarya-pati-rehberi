"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, PasswordField } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { signInAction } from "@/lib/actions/auth";
import { SIGNUP_PATH, type Portal } from "@/lib/portal";
import { initialFormState } from "@/lib/validation";

/**
 * Giriş formu (bireysel: /giris/bireysel, klinik: /giris/klinik). Portal yalnızca bağlantıları seçer;
 * girişten sonra yönlendirme hesap türüne göre yapılır (lib/actions/auth.ts).
 */
export function SignInForm({ next, notice, portal }: { next: string; notice?: string; portal: Portal }) {
  const [state, action] = useActionState(signInAction, initialFormState);
  const e = state.fieldErrors ?? {};

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {notice && state.status === "idle" && <FormAlert tone="info">{notice}</FormAlert>}
      {state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <input type="hidden" name="next" value={next} />
      <Field
        label="E-posta"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={state.values?.email}
        error={e.email}
        required
      />
      <PasswordField label="Şifre" name="password" autoComplete="current-password" error={e.password} required />
      <Link href="/klinik/sifremi-unuttum" className="self-end font-semibold text-forest underline underline-offset-4">
        Şifremi unuttum
      </Link>
      <SubmitButton pendingText="Giriş yapılıyor…">Giriş yap</SubmitButton>
      {portal === "bireysel" ? (
        <p className="text-center text-ink-muted">
          Hesabın yok mu?{" "}
          <Link href={SIGNUP_PATH.bireysel} className="font-semibold text-forest underline underline-offset-4">
            Hesap oluştur
          </Link>
        </p>
      ) : (
        <p className="text-center text-ink-muted">
          Kliniğin için hesap yok mu?{" "}
          <Link href={SIGNUP_PATH.klinik} className="font-semibold text-forest underline underline-offset-4">
            Başvuru yap
          </Link>
        </p>
      )}
    </form>
  );
}
