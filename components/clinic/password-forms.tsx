"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, PasswordField } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { requestPasswordResetAction, updatePasswordAction } from "@/lib/actions/auth";
import { initialFormState } from "@/lib/validation";

export function ForgotPasswordForm({ notice }: { notice?: string }) {
  const [state, action] = useActionState(requestPasswordResetAction, initialFormState);
  if (state.status === "success") {
    return <FormAlert tone="success">{state.message}</FormAlert>;
  }
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {notice && state.status === "idle" && <FormAlert tone="info">{notice}</FormAlert>}
      {state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <Field
        label="E-posta"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <SubmitButton pendingText="Gönderiliyor…">Şifre yenileme bağlantısı gönder</SubmitButton>
      <Link href="/giris/klinik" className="text-center font-semibold text-forest underline underline-offset-4">
        Girişe dön
      </Link>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action] = useActionState(updatePasswordAction, initialFormState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <PasswordField label="Yeni şifre" name="password" autoComplete="new-password" error={e.password} hint="En az 8 karakter." required />
      <PasswordField label="Yeni şifre (tekrar)" name="passwordConfirm" autoComplete="new-password" error={e.passwordConfirm} required />
      <SubmitButton pendingText="Kaydediliyor…">Şifreyi güncelle</SubmitButton>
    </form>
  );
}
