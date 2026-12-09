"use client";

import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { LoaderCircle, Phone, TriangleAlert } from "lucide-react";
import { PhotoManager, type PhotoItem } from "@/components/clinic/photo-manager";
import { Field, inputClass } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import {
  ANIMAL_SEX_LABELS,
  ANIMAL_SEXES,
  DISTRICTS,
  SPECIES,
  SPECIES_LABELS,
  TRI_STATE_LABELS,
  TRI_STATES,
} from "@/lib/constants";
import { initialFormState, type FormState } from "@/lib/validation";

export type ListingFormValues = {
  title: string;
  species: string;
  district: string;
  age_text: string;
  sex: string;
  vaccinated: string;
  neutered: string;
  health_notes: string;
  description: string;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: ListingFormValues;
  existingPhotos: { id: string; url: string }[];
  contact: { name: string; phone: string | null };
  mode: "create" | "edit";
  /** Yayındaki ilan düzenleniyorsa uyarı gösterilir. */
  isPublished?: boolean;
  reviewNote?: string | null;
};

function Choice({
  legend,
  name,
  options,
  labels,
  defaultValue,
  error,
}: {
  legend: string;
  name: string;
  options: readonly string[];
  labels: Record<string, string>;
  defaultValue: string;
  error?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2" aria-invalid={!!error}>
      <legend className="mb-1 font-bold text-forest">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border-2 border-mint bg-cream px-4 font-semibold text-ink transition has-[:checked]:border-forest has-[:checked]:bg-forest has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest"
          >
            <input type="radio" name={name} value={o} defaultChecked={o === defaultValue} className="sr-only" />
            {labels[o]}
          </label>
        ))}
      </div>
      {error && <p className="px-2 text-sm font-semibold text-danger">{error}</p>}
    </fieldset>
  );
}

export function ListingForm({ action, defaults, existingPhotos, contact, mode, isPublished, reviewNote }: Props) {
  const [state, dispatch, isPending] = useActionState(action, initialFormState);
  const [items, setItems] = useState<PhotoItem[]>(() =>
    existingPhotos.map((p) => ({ key: `e-${p.id}`, kind: "existing", id: p.id, url: p.url })),
  );
  const [photoError, setPhotoError] = useState<string>();
  const [title, setTitle] = useState(defaults.title);
  const [descLength, setDescLength] = useState(defaults.description.length);
  const formRef = useRef<HTMLFormElement>(null);

  const e = state.fieldErrors ?? {};
  const v = { ...defaults, ...(state.values ?? {}) };
  const processing = items.some((i) => i.kind === "processing");

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ready = items.filter((i) => i.kind !== "processing");
    if (ready.length === 0) {
      setPhotoError("En az 1 fotoğraf ekle.");
      formRef.current?.querySelector<HTMLElement>("input[type=file]")?.focus();
      return;
    }
    setPhotoError(undefined);

    const fd = new FormData(event.currentTarget);
    let n = 0;
    const order = ready.map((item) => {
      if (item.kind === "existing") return `e:${item.id}`;
      if (item.kind !== "new") throw new Error("unreachable");
      fd.append("newPhotos", item.blob, `foto-${n}.${item.blob.type === "image/webp" ? "webp" : "jpg"}`);
      return `n:${n++}`;
    });
    fd.set("photoOrder", JSON.stringify(order));
    startTransition(() => dispatch(fd));
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {isPublished && (
        <FormAlert tone="info">
          Değişiklik kaydedilince ilan tekrar incelemeye alınır ve onaylanana kadar akışta görünmez.
        </FormAlert>
      )}
      {reviewNote && (
        <div className="flex gap-2 rounded-2xl bg-blush/50 px-4 py-3 text-ink">
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-danger" strokeWidth={2} aria-hidden="true" />
          <p>
            <span className="font-semibold">Yönetici gerekçesi: </span>
            {reviewNote}
          </p>
        </div>
      )}
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display text-xl font-bold text-forest">Hayvan bilgileri</legend>
        <Field
          label="Adı veya kısa başlık"
          name="title"
          defaultValue={v.title}
          error={e.title}
          maxLength={80}
          placeholder="ör. Pamuk"
          onChange={(ev) => setTitle(ev.currentTarget.value)}
          required
        />
        <Choice legend="Tür" name="species" options={SPECIES} labels={SPECIES_LABELS} defaultValue={v.species} error={e.species} />
        <Field label="İlçe" name="district" error={e.district} hint="Hayvanın bulunduğu ilçe.">
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              name="district"
              defaultValue={v.district}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={`${inputClass} border-mint font-semibold`}
            >
              {DISTRICTS.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          label="Yaklaşık yaş (isteğe bağlı)"
          name="age_text"
          defaultValue={v.age_text}
          error={e.age_text}
          maxLength={40}
          placeholder="ör. Yaklaşık 2 yaş"
        />
        <Choice legend="Cinsiyet" name="sex" options={ANIMAL_SEXES} labels={ANIMAL_SEX_LABELS} defaultValue={v.sex} error={e.sex} />
        <Choice legend="Aşıları yapıldı mı?" name="vaccinated" options={TRI_STATES} labels={TRI_STATE_LABELS} defaultValue={v.vaccinated} error={e.vaccinated} />
        <Choice legend="Kısırlaştırıldı mı?" name="neutered" options={TRI_STATES} labels={TRI_STATE_LABELS} defaultValue={v.neutered} error={e.neutered} />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display text-xl font-bold text-forest">Hikâyesi</legend>
        <Field
          label="Açıklama"
          name="description"
          error={e.description}
          hint={
            <span className="flex justify-between gap-2">
              <span>Hayvanın davranışları, bakım ihtiyacı ve varsa sahiplendirme koşulları.</span>
              <span aria-hidden="true" className="shrink-0 tabular-nums">
                {descLength}/2000
              </span>
            </span>
          }
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              name="description"
              defaultValue={v.description}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              maxLength={2000}
              rows={6}
              onChange={(ev) => setDescLength(ev.currentTarget.value.length)}
              className="w-full rounded-3xl border-2 border-mint bg-cream px-4 py-3 text-ink placeholder:text-ink-muted aria-[invalid=true]:border-danger"
              required
            />
          )}
        </Field>
        <Field label="Sağlık notları (isteğe bağlı)" name="health_notes" error={e.health_notes}>
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              name="health_notes"
              defaultValue={v.health_notes}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              maxLength={1000}
              rows={3}
              className="w-full rounded-3xl border-2 border-mint bg-cream px-4 py-3 text-ink aria-[invalid=true]:border-danger"
            />
          )}
        </Field>
      </fieldset>

      <PhotoManager items={items} setItems={setItems} error={photoError ?? e.photos} title={title} />

      <section aria-labelledby="iletisim-baslik" className="flex flex-col gap-2 rounded-2xl bg-cream p-4">
        <h2 id="iletisim-baslik" className="font-display text-xl font-bold text-forest">
          İletişim
        </h2>
        <p className="font-semibold">{contact.name}</p>
        <p className="inline-flex items-center gap-2">
          <Phone className="size-4 text-forest" strokeWidth={2} aria-hidden="true" />
          {contact.phone ?? "Kurumsal telefon kaydı yok"}
        </p>
        <p className="text-sm text-ink-muted">
          İlanda kliniğin onaylı kurumsal bilgileri gösterilir; bu bölüm buradan değiştirilemez.
        </p>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href="/klinik/panel"
          className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-forest px-6 font-semibold text-forest transition hover:bg-mint active:scale-95"
        >
          Vazgeç
        </Link>
        <button
          type="submit"
          disabled={isPending || processing}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-forest px-8 font-bold text-white transition hover:bg-forest-hover active:scale-95 disabled:cursor-wait disabled:opacity-80"
        >
          {(isPending || processing) && <LoaderCircle className="size-5 motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" />}
          {isPending ? "Gönderiliyor…" : processing ? "Fotoğraflar hazırlanıyor…" : mode === "create" ? "İncelemeye gönder" : "Kaydet ve incelemeye gönder"}
        </button>
      </div>
    </form>
  );
}
