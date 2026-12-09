"use client";

import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import { ClinicContactNotice, type ClinicIdentity } from "@/components/account/clinic-contact-notice";
import { PhotoManager, type PhotoItem } from "@/components/clinic/photo-manager";
import { Field, inputClass } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { DISTRICTS, LOST_KINDS, MAX_PHOTOS_PER_LOST_POST, SPECIES, SPECIES_LABELS, type LostKind } from "@/lib/constants";
import { lostDateLabel } from "@/lib/lost";
import { initialFormState, todayInIstanbul, type FormState } from "@/lib/validation";

export type LostPostFormValues = {
  kind: string;
  species: string;
  pet_name: string;
  district: string;
  neighborhood: string;
  event_date: string;
  distinguishing_marks: string;
  description: string;
  contact_phone: string;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: LostPostFormValues;
  existingPhotos: { id: string; url: string }[];
  mode: "create" | "edit";
  isPublished?: boolean;
  reviewNote?: string | null;
  /** Onaylı klinik formu: tip sabit "Bulundu", telefon yerine kurumsal numara (CLAUDE.md 5C). */
  clinic?: ClinicIdentity | null;
  /** "Vazgeç" bağlantısı (hesabın paneli). */
  cancelHref?: string;
};

const KIND_CHOICES: Record<LostKind, { title: string; text: string }> = {
  kayip: { title: "Kayıp", text: "Hayvanımı kaybettim" },
  bulundu: { title: "Bulundu", text: "Bir hayvan buldum, sahibini arıyorum" },
};

const CHIP =
  "inline-flex min-h-11 cursor-pointer items-center rounded-full border-2 border-mint bg-cream px-4 font-semibold text-ink transition has-[:checked]:border-forest has-[:checked]:bg-forest has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest";

const TEXTAREA =
  "w-full rounded-3xl border-2 border-mint bg-cream px-4 py-3 text-ink placeholder:text-ink-muted aria-[invalid=true]:border-danger";

export function LostPostForm({
  action,
  defaults,
  existingPhotos,
  mode,
  isPublished,
  reviewNote,
  clinic,
  cancelHref = "/hesabim",
}: Props) {
  const [state, dispatch, isPending] = useActionState(action, initialFormState);
  const [items, setItems] = useState<PhotoItem[]>(() =>
    existingPhotos.map((p) => ({
      key: `e-${p.id}`,
      kind: "existing",
      id: p.id,
      url: p.url,
    })),
  );
  const [photoError, setPhotoError] = useState<string>();
  const v = { ...defaults, ...(state.values ?? {}) };
  const [kind, setKind] = useState<string>(clinic ? "bulundu" : v.kind);
  const [descLength, setDescLength] = useState(defaults.description.length);
  const formRef = useRef<HTMLFormElement>(null);

  const e = state.fieldErrors ?? {};
  const processing = items.some((i) => i.kind === "processing");
  const dateLabel = kind === "bulundu" || kind === "kayip" ? lostDateLabel(kind) : "Kaybolma / bulunma tarihi";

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

      {clinic ? (
        <div className="flex flex-col gap-1 rounded-3xl border-2 border-forest bg-mint px-5 py-3">
          <input type="hidden" name="kind" value="bulundu" />
          <p className="font-display text-lg font-bold text-forest">İlan türü: {KIND_CHOICES.bulundu.title}</p>
          <p className="text-ink-muted">
            Klinik hesabıyla yalnızca bulunan hayvanlar için, sahibini aramak üzere ilan verebilirsin.
          </p>
          {e.kind && <p className="text-sm font-semibold text-danger">{e.kind}</p>}
        </div>
      ) : (
        <fieldset className="flex flex-col gap-2" aria-invalid={!!e.kind}>
          <legend className="mb-1 font-display text-xl font-bold text-forest">İlan türü</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {LOST_KINDS.map((k) => (
              <label
                key={k}
                className="flex min-h-11 cursor-pointer flex-col gap-0.5 rounded-3xl border-2 border-mint bg-cream px-5 py-3 transition has-[:checked]:border-forest has-[:checked]:bg-mint has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest"
              >
                <input
                  type="radio"
                  name="kind"
                  value={k}
                  defaultChecked={k === v.kind}
                  onChange={() => setKind(k)}
                  className="sr-only"
                />
                <span className="font-display text-lg font-bold text-forest">{KIND_CHOICES[k].title}</span>
                <span className="text-ink-muted">{KIND_CHOICES[k].text}</span>
              </label>
            ))}
          </div>
          {e.kind && <p className="px-2 text-sm font-semibold text-danger">{e.kind}</p>}
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display text-xl font-bold text-forest">Hayvan bilgileri</legend>
        <fieldset className="flex flex-col gap-2" aria-invalid={!!e.species}>
          <legend className="mb-1 font-bold text-forest">Hayvan türü</legend>
          <div className="flex flex-wrap gap-2">
            {SPECIES.map((s) => (
              <label key={s} className={CHIP}>
                <input type="radio" name="species" value={s} defaultChecked={s === v.species} className="sr-only" />
                {SPECIES_LABELS[s]}
              </label>
            ))}
          </div>
          {e.species && <p className="px-2 text-sm font-semibold text-danger">{e.species}</p>}
        </fieldset>
        <Field
          label="Hayvanın adı (isteğe bağlı)"
          name="pet_name"
          defaultValue={v.pet_name}
          error={e.pet_name}
          maxLength={40}
          placeholder="ör. Pamuk"
          hint={kind === "bulundu" ? "Tasmasında ad yazıyorsa ekleyebilirsin." : undefined}
        />
        <Field
          label="Belirgin özellikler"
          name="distinguishing_marks"
          error={e.distinguishing_marks}
          hint="Renk, tasma, çip, yara izi, davranış… Tanımaya yardımcı olacak her şey."
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              name="distinguishing_marks"
              defaultValue={v.distinguishing_marks}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              maxLength={500}
              rows={3}
              placeholder="ör. Beyaz, kısa tüylü, mavi tasmalı"
              className={TEXTAREA}
              required
            />
          )}
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display text-xl font-bold text-forest">Nerede, ne zaman?</legend>
        <Field label="İlçe" name="district" error={e.district}>
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              name="district"
              defaultValue={v.district}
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
          label="Mahalle veya semt (isteğe bağlı)"
          name="neighborhood"
          defaultValue={v.neighborhood}
          error={e.neighborhood}
          maxLength={80}
          placeholder="ör. Kemalpaşa"
          hint="Açık ev adresi yazma; mahalle veya semt yeterli."
        />
        <Field
          label={dateLabel}
          name="event_date"
          type="date"
          defaultValue={v.event_date}
          error={e.event_date}
          max={todayInIstanbul()}
          required
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display text-xl font-bold text-forest">Açıklama</legend>
        <Field
          label="Açıklama"
          name="description"
          error={e.description}
          hint={
            <span className="flex justify-between gap-2">
              <span>
                {kind === "bulundu"
                  ? "Hayvanı nerede bulduğun, şu an nerede kaldığı ve sahibinin kendini nasıl tanıtması gerektiği."
                  : "Nasıl kaybolduğu, huyları ve görenlerin ne yapması gerektiği."}
              </span>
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
              className={TEXTAREA}
              required
            />
          )}
        </Field>
      </fieldset>

      <PhotoManager
        items={items}
        setItems={setItems}
        error={photoError ?? e.photos}
        title={kind === "bulundu" ? "Bulunan hayvan" : "Kayıp hayvan"}
        max={MAX_PHOTOS_PER_LOST_POST}
      />

      {clinic ? (
        <fieldset className="flex flex-col gap-3 rounded-3xl bg-cream p-4 sm:p-5">
          <legend className="sr-only">İletişim</legend>
          <h2 className="font-display text-xl font-bold text-forest">İletişim</h2>
          <ClinicContactNotice clinic={clinic} />
        </fieldset>
      ) : (
        <fieldset className="flex flex-col gap-4 rounded-3xl bg-cream p-4 sm:p-5">
          <legend className="sr-only">İletişim</legend>
          <h2 className="font-display text-xl font-bold text-forest">İletişim</h2>
          <Field
            label="İletişim telefonu"
            name="contact_phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0532 123 45 67"
            defaultValue={v.contact_phone}
            error={e.contact_phone}
            hint="Bu numara ilanda herkese açık gösterilir. İlanı kapatınca numara silinir."
            required
          />
          <div className="flex flex-col gap-1">
            <label className="flex items-start gap-3 rounded-2xl bg-white p-3">
              <input
                type="checkbox"
                name="phone_consent"
                defaultChecked={mode === "edit"}
                aria-invalid={!!e.phone_consent}
                aria-describedby={e.phone_consent ? "telefon-onay-hata" : undefined}
                className="mt-1 size-5 shrink-0 accent-forest"
                required
              />
              <span className="font-semibold">Telefon numaramın ilanda yayımlanmasını kabul ediyorum</span>
            </label>
            {e.phone_consent && (
              <p id="telefon-onay-hata" className="px-2 text-sm font-semibold text-danger">
                {e.phone_consent}
              </p>
            )}
          </div>
        </fieldset>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={cancelHref}
          className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-forest px-6 font-semibold text-forest transition hover:bg-mint active:scale-95"
        >
          Vazgeç
        </Link>
        <button
          type="submit"
          disabled={isPending || processing}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-forest px-8 font-bold text-white transition hover:bg-forest-hover active:scale-95 disabled:cursor-wait disabled:opacity-80"
        >
          {(isPending || processing) && (
            <LoaderCircle className="size-5 motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" />
          )}
          {isPending
            ? "Gönderiliyor…"
            : processing
              ? "Fotoğraflar hazırlanıyor…"
              : mode === "create"
                ? "İncelemeye gönder"
                : "Kaydet ve incelemeye gönder"}
        </button>
      </div>
    </form>
  );
}
