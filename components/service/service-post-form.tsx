"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import { ClinicContactNotice, type ClinicIdentity } from "@/components/account/clinic-contact-notice";
import { PhotoManager, type PhotoItem } from "@/components/clinic/photo-manager";
import { Field, inputClass } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import {
  DISTRICTS,
  MAX_PHOTOS_PER_SERVICE_POST,
  SERVICE_KIND_LABELS,
  SERVICE_KINDS,
  SERVICE_SPECIES,
  SERVICE_SPECIES_LABELS,
  SERVICE_TYPE_HINTS,
  SERVICE_TYPE_LABELS,
  SERVICE_TYPES,
  type ServiceKind,
} from "@/lib/constants";
import { initialFormState, todayInIstanbul, type FormState } from "@/lib/validation";
import { SERVICE_TYPE_ICONS } from "./badges";

export type ServicePostFormValues = {
  kind: string;
  service_type: string;
  species: string;
  district: string;
  title: string;
  description: string;
  schedule: string; // "tarih" | "esnek" | ""
  start_date: string;
  end_date: string;
  price_text: string;
  contact_phone: string;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: ServicePostFormValues;
  existingPhotos: { id: string; url: string }[];
  mode: "create" | "edit";
  isPublished?: boolean;
  reviewNote?: string | null;
  /** Onaylı klinik formu: tip sabit "Hizmet veriyorum", telefon/onaylar yerine kurumsal numara (CLAUDE.md 5C). */
  clinic?: ClinicIdentity | null;
  /** "Vazgeç" bağlantısı (hesabın paneli). */
  cancelHref?: string;
};

const KIND_TEXT: Record<ServiceKind, string> = {
  arayan: "Hayvanım için bakıcı veya gezdirici arıyorum",
  veren: "Hayvan bakımı veya gezdirme hizmeti veriyorum",
};

const CARD =
  "flex min-h-11 cursor-pointer rounded-3xl border-2 border-mint bg-cream px-5 py-3 transition has-[:checked]:border-forest has-[:checked]:bg-mint has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest";

const CHIP =
  "inline-flex min-h-11 cursor-pointer items-center rounded-full border-2 border-mint bg-cream px-4 font-semibold text-ink transition has-[:checked]:border-forest has-[:checked]:bg-forest has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest";

const TEXTAREA =
  "w-full rounded-3xl border-2 border-mint bg-cream px-4 py-3 text-ink placeholder:text-ink-muted aria-[invalid=true]:border-danger";

function ErrorText({ children }: { children?: string }) {
  return children ? <p className="px-2 text-sm font-semibold text-danger">{children}</p> : null;
}

export function ServicePostForm({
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
  const v = { ...defaults, ...(state.values ?? {}) };
  const [kind, setKind] = useState<string>(clinic ? "veren" : v.kind);
  const [schedule, setSchedule] = useState<string>(v.schedule);
  const [descLength, setDescLength] = useState(defaults.description.length);

  const e = state.fieldErrors ?? {};
  const processing = items.some((i) => i.kind === "processing");
  const today = todayInIstanbul();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ready = items.filter((i) => i.kind !== "processing");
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
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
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
          <input type="hidden" name="kind" value="veren" />
          <p className="font-display text-lg font-bold text-forest">İlan tipi: {SERVICE_KIND_LABELS.veren}</p>
          <p className="text-ink-muted">
            Klinik hesabıyla yalnızca verdiğin hizmetler (gezdirme, bakım, konaklama) için ilan verebilirsin.
          </p>
          <ErrorText>{e.kind}</ErrorText>
        </div>
      ) : (
        <fieldset className="flex flex-col gap-2" aria-invalid={!!e.kind}>
          <legend className="mb-1 font-display text-xl font-bold text-forest">İlan tipi</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {SERVICE_KINDS.map((k) => (
              <label key={k} className={`${CARD} flex-col gap-0.5`}>
                <input
                  type="radio"
                  name="kind"
                  value={k}
                  defaultChecked={k === v.kind}
                  onChange={() => setKind(k)}
                  className="sr-only"
                />
                <span className="font-display text-lg font-bold text-forest">{SERVICE_KIND_LABELS[k]}</span>
                <span className="text-ink-muted">{KIND_TEXT[k]}</span>
              </label>
            ))}
          </div>
          <ErrorText>{e.kind}</ErrorText>
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-2" aria-invalid={!!e.service_type}>
        <legend className="mb-1 font-display text-xl font-bold text-forest">Hizmet türü</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {SERVICE_TYPES.map((t) => {
            const Icon = SERVICE_TYPE_ICONS[t];
            return (
              <label key={t} className={`${CARD} items-center gap-3`}>
                <input type="radio" name="service_type" value={t} defaultChecked={t === v.service_type} className="sr-only" />
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white">
                  <Icon className="size-5 text-forest" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="flex flex-col">
                  <span className="font-bold text-forest">{SERVICE_TYPE_LABELS[t]}</span>
                  <span className="text-sm text-ink-muted">{SERVICE_TYPE_HINTS[t]}</span>
                </span>
              </label>
            );
          })}
        </div>
        <ErrorText>{e.service_type}</ErrorText>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display text-xl font-bold text-forest">Nerede, hangi hayvan?</legend>
        <fieldset className="flex flex-col gap-2" aria-invalid={!!e.species}>
          <legend className="mb-1 font-bold text-forest">Hayvan türü</legend>
          <div className="flex flex-wrap gap-2">
            {SERVICE_SPECIES.map((s) => (
              <label key={s} className={CHIP}>
                <input type="radio" name="species" value={s} defaultChecked={s === v.species} className="sr-only" />
                {SERVICE_SPECIES_LABELS[s]}
              </label>
            ))}
          </div>
          <ErrorText>{e.species}</ErrorText>
        </fieldset>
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
      </fieldset>

      <fieldset className="flex flex-col gap-3" aria-invalid={!!e.schedule}>
        <legend className="mb-1 font-display text-xl font-bold text-forest">Ne zaman?</legend>
        <div className="flex flex-wrap gap-2">
          <label className={CHIP}>
            <input
              type="radio"
              name="schedule"
              value="tarih"
              defaultChecked={v.schedule === "tarih"}
              onChange={() => setSchedule("tarih")}
              className="sr-only"
            />
            Belirli tarihler
          </label>
          <label className={CHIP}>
            <input
              type="radio"
              name="schedule"
              value="esnek"
              defaultChecked={v.schedule === "esnek"}
              onChange={() => setSchedule("esnek")}
              className="sr-only"
            />
            Düzenli / esnek
          </label>
        </div>
        <ErrorText>{e.schedule}</ErrorText>
        {schedule === "tarih" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Başlangıç" name="start_date" type="date" defaultValue={v.start_date} error={e.start_date} required />
            <Field label="Bitiş" name="end_date" type="date" defaultValue={v.end_date} error={e.end_date} min={today} required />
          </div>
        )}
        {schedule === "esnek" && (
          <p className="px-2 text-sm text-ink-muted">
            Hangi gün ve saatlerde uygun olduğunu açıklamada yazabilirsin (ör. “hafta içi akşamları”).
          </p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display text-xl font-bold text-forest">İlan</legend>
        <Field
          label="Başlık"
          name="title"
          defaultValue={v.title}
          error={e.title}
          maxLength={80}
          placeholder={
            kind === "veren" ? "ör. Serdivan'da hafta içi köpek gezdirme" : "ör. Tatildeyken kedime 5 gün bakacak biri"
          }
          hint="Hizmeti ve hayvanı anlat. Kişi adı veya açık adres yazma."
          required
        />
        <Field
          label="Açıklama"
          name="description"
          error={e.description}
          hint={
            <span className="flex justify-between gap-2">
              <span>
                {kind === "veren"
                  ? "Deneyimin, hangi gün ve saatlerde uygun olduğun, kaç hayvanla ilgilenebileceğin ve tanışma koşulların."
                  : "Hayvanın huyları, bakım ihtiyacı (mama, ilaç, gezdirme), kaç gün/ziyaret gerektiği ve beklentilerin."}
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
        <Field
          label="Ücret (isteğe bağlı)"
          name="price_text"
          defaultValue={v.price_text}
          error={e.price_text}
          maxLength={60}
          placeholder="ör. Görüşülür, Günlük 300 TL"
          hint="Ödeme site üzerinden yapılmaz; taraflar kendi arasında anlaşır."
        />
      </fieldset>

      <PhotoManager
        items={items}
        setItems={setItems}
        error={e.photos}
        title={kind === "veren" ? "Hizmet ilanı" : "Bakıcı aranan hayvan"}
        max={MAX_PHOTOS_PER_SERVICE_POST}
      />
      <p className="-mt-3 px-2 text-sm text-ink-muted">
        Fotoğraf isteğe bağlıdır; fotoğrafsız ilanlarda hizmet türünün simgesi gösterilir.
      </p>

      {clinic ? (
        <fieldset className="flex flex-col gap-3 rounded-3xl bg-cream p-4 sm:p-5">
          <legend className="sr-only">İletişim</legend>
          <h2 className="font-display text-xl font-bold text-forest">İletişim</h2>
          <ClinicContactNotice clinic={clinic} />
        </fieldset>
      ) : (
        <fieldset className="flex flex-col gap-4 rounded-3xl bg-cream p-4 sm:p-5">
          <legend className="sr-only">İletişim ve onaylar</legend>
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
                aria-describedby={e.phone_consent ? "is-telefon-onay-hata" : undefined}
                className="mt-1 size-5 shrink-0 accent-forest"
                required
              />
              <span className="font-semibold">Telefon numaramın ilanda yayımlanmasını kabul ediyorum</span>
            </label>
            {e.phone_consent && (
              <p id="is-telefon-onay-hata" className="px-2 text-sm font-semibold text-danger">
                {e.phone_consent}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <label className="flex items-start gap-3 rounded-2xl bg-white p-3">
              <input
                type="checkbox"
                name="adult_consent"
                defaultChecked={mode === "edit"}
                aria-invalid={!!e.adult_consent}
                aria-describedby={e.adult_consent ? "is-yas-onay-hata" : undefined}
                className="mt-1 size-5 shrink-0 accent-forest"
                required
              />
              <span className="font-semibold">
                18 yaşından büyüğüm. 18 yaşından küçüklerin iş ilanı vermemesi gerektiğini biliyorum.
              </span>
            </label>
            {e.adult_consent && (
              <p id="is-yas-onay-hata" className="px-2 text-sm font-semibold text-danger">
                {e.adult_consent}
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
