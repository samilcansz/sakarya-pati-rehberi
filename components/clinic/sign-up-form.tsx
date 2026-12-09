"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { Field, inputClass, PasswordField } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { signUpAction } from "@/lib/actions/auth";
import { DISTRICTS } from "@/lib/constants";
import { initialFormState } from "@/lib/validation";

export function SignUpForm() {
  const [state, action] = useActionState(signUpAction, initialFormState);
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-mint motion-safe:animate-[heart-pop_0.8s_ease-out]">
          <MailCheck className="size-8 text-forest" strokeWidth={2} aria-hidden="true" />
        </span>
        <FormAlert tone="success">{state.message}</FormAlert>
        <p className="text-sm text-ink-muted">
          E-posta gelmediyse gereksiz (spam) klasörünü kontrol et. Doğrulama bağlantısını açtıktan sonra{" "}
          <Link href="/giris/klinik" className="font-semibold text-forest underline underline-offset-4">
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

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display text-xl font-bold text-forest">Klinik bilgileri</legend>
        <Field label="Klinik adı" name="clinicName" defaultValue={v.clinicName} error={e.clinicName} autoComplete="organization" maxLength={120} required />
        <Field label="İlçe" name="district" error={e.district}>
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              name="district"
              defaultValue={v.district ?? ""}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              required
              className={`${inputClass} border-mint font-semibold`}
            >
              <option value="" disabled>
                İlçe seç…
              </option>
              {DISTRICTS.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          label="Kurumsal telefon"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0264 123 45 67"
          defaultValue={v.phone}
          error={e.phone}
          hint="Kliniğin herkese açık kurumsal numarası. İlanlarda bu numara gösterilir."
          required
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display text-xl font-bold text-forest">Hesap bilgileri</legend>
        <Field
          label="E-posta"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={v.email}
          error={e.email}
          hint="Doğrulama bağlantısı bu adrese gelir. E-posta adresin hiçbir yerde herkese açık gösterilmez."
          required
        />
        <PasswordField label="Şifre" name="password" autoComplete="new-password" error={e.password} hint="En az 8 karakter." required />
      </fieldset>

      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-3 rounded-2xl bg-cream p-3">
          <input
            type="checkbox"
            name="kvkk"
            defaultChecked={false}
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
            &apos;ni okudum; başvurum için bilgilerimin işlenmesini kabul ediyorum.
          </span>
        </label>
        {e.kvkk && (
          <p id="kvkk-hata" className="px-2 text-sm font-semibold text-danger">
            {e.kvkk}
          </p>
        )}
      </div>

      <SubmitButton pendingText="Gönderiliyor…">Başvuruyu gönder</SubmitButton>
      <p className="text-center text-ink-muted">
        Zaten hesabın var mı?{" "}
        <Link href="/giris/klinik" className="font-semibold text-forest underline underline-offset-4">
          Giriş yap
        </Link>
      </p>
    </form>
  );
}
