"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, inputClass } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  DISTRICTS,
  INSTITUTION_TYPE_LABELS,
  INSTITUTION_TYPES,
  PHONE_LABEL_LABELS,
  PHONE_LABELS,
} from "@/lib/constants";
import { initialFormState, type FormState } from "@/lib/validation";

export type InstitutionFormValues = Record<
  | "name" | "type" | "district" | "address" | "lat" | "lng" | "phone" | "phone_label"
  | "hours" | "acceptance_notes" | "website" | "source_url" | "show_in_directory" | "last_checked_at",
  string
>;

const textareaClass =
  "w-full rounded-3xl border-2 border-mint bg-cream px-4 py-3 text-ink aria-[invalid=true]:border-danger";

export function InstitutionForm({
  action,
  defaults,
  submitLabel,
  cancelHref,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: InstitutionFormValues;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, dispatch] = useActionState(action, initialFormState);
  const e = state.fieldErrors ?? {};
  const v = { ...defaults, ...(state.values ?? {}) };
  // Sunucu hatasından sonra React formu sıfırlar; key ile değerleri state.values'tan yeniden kur.
  const formKey = JSON.stringify(state.values ?? {});

  return (
    <form key={formKey} action={dispatch} noValidate className="flex flex-col gap-5">
      <FormAlert tone="info">
        Kurum adı, adres, telefon, saat ve kabul koşullarını yalnızca kamuya açık kurumsal kaynaktan al. Bilmediğin alanı boş bırak.
      </FormAlert>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}

      <Field label="Kurum adı" name="name" defaultValue={v.name} error={e.name} maxLength={200} required />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Tür" name="type" error={e.type}>
          {({ id, describedBy, invalid }) => (
            <select id={id} name="type" defaultValue={v.type} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} border-mint font-semibold`}>
              {INSTITUTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {INSTITUTION_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="İlçe" name="district" error={e.district}>
          {({ id, describedBy, invalid }) => (
            <select id={id} name="district" defaultValue={v.district} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} border-mint font-semibold`}>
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
      </div>
      <Field label="Adres (isteğe bağlı)" name="address" error={e.address}>
        {({ id, describedBy, invalid }) => (
          <textarea id={id} name="address" defaultValue={v.address} rows={2} maxLength={300} aria-invalid={invalid} aria-describedby={describedBy} className={textareaClass} />
        )}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Enlem (isteğe bağlı)" name="lat" defaultValue={v.lat} error={e.lat} inputMode="decimal" placeholder="ör. 40.7569" />
        <Field label="Boylam (isteğe bağlı)" name="lng" defaultValue={v.lng} error={e.lng} inputMode="decimal" placeholder="ör. 30.3783" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Telefon (isteğe bağlı)" name="phone" type="tel" defaultValue={v.phone} error={e.phone} placeholder="0264 123 45 67" />
        <Field label="Telefon etiketi" name="phone_label" error={e.phone_label}>
          {({ id, describedBy, invalid }) => (
            <select id={id} name="phone_label" defaultValue={v.phone_label} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} border-mint font-semibold`}>
              {PHONE_LABELS.map((l) => (
                <option key={l} value={l}>
                  {PHONE_LABEL_LABELS[l]}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <Field label="Çalışma saatleri (isteğe bağlı)" name="hours" defaultValue={v.hours} error={e.hours} maxLength={300} hint="Sadece kurum yayımlamışsa." />
      <Field label="Sokak hayvanı kabul koşulları (isteğe bağlı)" name="acceptance_notes" error={e.acceptance_notes} hint="Sadece kurum yayımlamışsa.">
        {({ id, describedBy, invalid }) => (
          <textarea id={id} name="acceptance_notes" defaultValue={v.acceptance_notes} rows={3} maxLength={1000} aria-invalid={invalid} aria-describedby={describedBy} className={textareaClass} />
        )}
      </Field>
      <Field label="Web sitesi (isteğe bağlı)" name="website" type="url" inputMode="url" defaultValue={v.website} error={e.website} placeholder="https://" hint="Kurumun kendi sitesi. Kartta “Web sitesi” bağlantısı olarak görünür." />
      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
        <Field label="Kaynak bağlantısı (isteğe bağlı)" name="source_url" type="url" inputMode="url" defaultValue={v.source_url} error={e.source_url} placeholder="https://" hint="Bilgiyi doğruladığın sayfa. Web sitesinden farklıysa kartta “Kaynak” olarak görünür." />
        <Field label="Son kontrol tarihi" name="last_checked_at" type="date" defaultValue={v.last_checked_at} error={e.last_checked_at} required />
      </div>

      <label className="flex cursor-pointer items-start justify-between gap-4 rounded-3xl bg-cream p-4">
        <span className="flex flex-col gap-1">
          <span className="font-semibold text-ink">Rehberde göster</span>
          <span id="show_in_directory-hint" className="text-sm text-ink-muted">
            Kapalıysa kurum /rehber listesinde ve rehber sayılarında yer almaz; bu kuruma bağlı kliniğin ilanlarında klinik adı ve
            telefonu görünmeye devam eder.
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          name="show_in_directory"
          defaultChecked={v.show_in_directory === "on"}
          aria-describedby="show_in_directory-hint"
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative mt-1 inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-ink-muted/60 transition peer-checked:bg-forest peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest after:absolute after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5 motion-reduce:transition-none motion-reduce:after:transition-none"
        />
      </label>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={cancelHref}
          className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-forest px-6 font-semibold text-forest transition hover:bg-mint active:scale-95"
        >
          Vazgeç
        </Link>
        <div className="sm:w-auto sm:min-w-64">
          <SubmitButton pendingText="Kaydediliyor…">{submitLabel}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
