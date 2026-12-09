"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, Star, Trash2, TriangleAlert } from "lucide-react";
import { MAX_PHOTOS_PER_LISTING } from "@/lib/constants";
import { PhotoError, processPhoto } from "@/lib/image";

export type PhotoItem =
  | { key: string; kind: "existing"; id: string; url: string }
  | { key: string; kind: "new"; blob: Blob; url: string }
  | { key: string; kind: "processing"; name: string };

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;
const ICON_BUTTON =
  "grid size-11 place-items-center rounded-full text-forest transition hover:bg-mint active:scale-95 disabled:opacity-30 disabled:hover:bg-transparent";

let counter = 0;
const nextKey = () => `p${++counter}`;

/**
 * Fotoğraf seçme, tarayıcıda küçültme (lib/image.ts), sıralama ve kapak seçimi.
 * İlk fotoğraf kapak olur. Durum üst bileşende tutulur (gönderirken gerekiyor).
 */
export function PhotoManager({
  items,
  setItems,
  error,
  title,
  max = MAX_PHOTOS_PER_LISTING,
}: {
  items: PhotoItem[];
  setItems: React.Dispatch<React.SetStateAction<PhotoItem[]>>;
  error?: string;
  title: string;
  /** En fazla fotoğraf sayısı (sahiplendirme 6, kayıp ilanı 4). */
  max?: number;
}) {
  const inputId = useId();
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());

  // Sayfadan çıkınca önizleme URL'lerini bırak
  useEffect(() => {
    const set = urls.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const slots = max - items.length;

  async function onFiles(list: FileList | null) {
    if (!list?.length) return;
    const files = Array.from(list);
    const accepted = files.slice(0, Math.max(0, slots));
    const errors: string[] = [];
    if (files.length > accepted.length) {
      errors.push(`En fazla ${max} fotoğraf ekleyebilirsin; ${files.length - accepted.length} fotoğraf eklenmedi.`);
    }
    const placeholders = accepted.map((f) => ({ key: nextKey(), kind: "processing" as const, name: f.name }));
    setItems((prev) => [...prev, ...placeholders]);
    setFileErrors(errors);
    if (inputRef.current) inputRef.current.value = "";

    // Sırayla işle (telefonlarda bellek sınırlı)
    let added = 0;
    for (const [i, file] of accepted.entries()) {
      const key = placeholders[i].key;
      try {
        const blob = await processPhoto(file);
        const url = URL.createObjectURL(blob);
        urls.current.add(url);
        setItems((prev) => prev.map((it) => (it.key === key ? { key, kind: "new", blob, url } : it)));
        added++;
      } catch (e) {
        setItems((prev) => prev.filter((it) => it.key !== key));
        const message = e instanceof PhotoError ? e.message : "Fotoğraf işlenemedi.";
        errors.push(`${file.name}: ${message}`);
        setFileErrors([...errors]);
      }
    }
    if (added) setAnnouncement(`${added} fotoğraf eklendi.`);
  }

  function move(index: number, to: number) {
    setItems((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(to, 0, item);
      return next;
    });
    setAnnouncement(to === 0 ? "Kapak fotoğrafı değişti." : `Fotoğraf ${to + 1}. sıraya taşındı.`);
  }

  function remove(index: number) {
    setItems((prev) => {
      const item = prev[index];
      if (item.kind === "new") {
        URL.revokeObjectURL(item.url);
        urls.current.delete(item.url);
      }
      return prev.filter((_, i) => i !== index);
    });
    setAnnouncement("Fotoğraf kaldırıldı.");
  }

  const describedBy = [`${inputId}-uyari`, error ? `${inputId}-hata` : ""].filter(Boolean).join(" ");

  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={describedBy}>
      <legend className="mb-1 font-display text-xl font-bold text-forest">Fotoğraflar</legend>

      <p id={`${inputId}-uyari`} className="flex gap-2 rounded-2xl bg-peach-light px-4 py-3 text-ink">
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-forest" {...ICON} />
        Yalnızca yayımlanmasına izin verilen fotoğrafları yükleyin. Fotoğrafta kişisel bilgi (yüz, plaka, adres, telefon vb.)
        görünmemelidir.
      </p>
      <p className="text-sm text-ink-muted">
        En fazla {max} fotoğraf (JPEG, PNG, WebP veya HEIC; her biri en fazla 10 MB). İlk fotoğraf kapak olur.
        Fotoğraflar yüklenmeden önce küçültülür ve konum gibi gizli bilgileri silinir.
      </p>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((item, index) => (
          <li key={item.key} className="flex flex-col overflow-hidden rounded-2xl bg-cream">
            <div className="relative aspect-[4/3] bg-peach-light">
              {item.kind === "processing" ? (
                <div className="grid h-full place-items-center p-2 text-center text-sm text-ink-muted">
                  <span className="flex flex-col items-center gap-1">
                    <LoaderCircle className="size-6 text-forest motion-safe:animate-spin" {...ICON} />
                    Hazırlanıyor…
                  </span>
                </div>
              ) : (
                // Önizleme: blob/Storage URL'si; next/image gerekmez
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url} alt={`${title || "İlan"} fotoğrafı ${index + 1}`} className="h-full w-full object-cover" />
              )}
              {index === 0 && item.kind !== "processing" && (
                <span className="absolute left-2 top-2 rounded-full bg-forest px-2.5 py-0.5 text-xs font-bold text-white">Kapak</span>
              )}
            </div>
            {item.kind !== "processing" && (
              <div className="flex flex-col items-stretch px-1 py-1">
                <div className="flex items-center justify-between">
                  <button type="button" className={ICON_BUTTON} disabled={index === 0} onClick={() => move(index, index - 1)}>
                    <ArrowLeft className="size-5" {...ICON} />
                    <span className="sr-only">Fotoğraf {index + 1}: öne taşı</span>
                  </button>
                  <button type="button" className={ICON_BUTTON} disabled={index === items.length - 1} onClick={() => move(index, index + 1)}>
                    <ArrowRight className="size-5" {...ICON} />
                    <span className="sr-only">Fotoğraf {index + 1}: arkaya taşı</span>
                  </button>
                  <button type="button" className={`${ICON_BUTTON} text-danger hover:bg-blush/50`} onClick={() => remove(index)}>
                    <Trash2 className="size-5" {...ICON} />
                    <span className="sr-only">Fotoğraf {index + 1}: kaldır</span>
                  </button>
                </div>
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => move(index, 0)}
                    className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full text-sm font-semibold text-forest hover:bg-mint"
                  >
                    <Star className="size-4" {...ICON} />
                    Kapak yap
                    <span className="sr-only"> (fotoğraf {index + 1})</span>
                  </button>
                )}
              </div>
            )}
          </li>
        ))}

        {slots > 0 && (
          <li>
            <label
              htmlFor={inputId}
              className="flex aspect-[4/3] h-full min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-forest/40 bg-card p-3 text-center font-semibold text-forest transition hover:border-forest hover:bg-mint/40 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest"
            >
              <ImagePlus className="size-8" {...ICON} />
              Fotoğraf ekle
              <span className="text-sm font-normal text-ink-muted">
                {items.length}/{max}
              </span>
              <input
                ref={inputRef}
                id={inputId}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                className="sr-only"
                onChange={(e) => onFiles(e.currentTarget.files)}
              />
            </label>
          </li>
        )}
      </ul>

      {fileErrors.length > 0 && (
        <ul role="alert" className="flex flex-col gap-1 rounded-2xl bg-blush/50 px-4 py-3 text-sm font-semibold text-danger">
          {fileErrors.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {error && (
        <p id={`${inputId}-hata`} className="px-2 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </fieldset>
  );
}
