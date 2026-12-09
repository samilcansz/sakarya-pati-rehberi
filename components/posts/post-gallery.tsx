"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

export type GalleryPhoto = { id: string; src: string; alt: string; unoptimized?: boolean };

/**
 * İlan detay galerisi (sahiplendirme, kayıp, iş ilanı): büyük ana fotoğraf (4:5) + altında küçük önizlemeler;
 * önizlemeye tıklayınca ana fotoğraf değişir. `band` fotoğrafın altında koyu yeşil şerit olarak gösterilir
 * ("Bu dost yuvasını buldu", "Kavuştu" …). Fotoğraf yoksa `placeholder` gösterilir.
 */
export function PostGallery({
  photos,
  title,
  band,
  sample = false,
  dimmed = false,
  placeholder,
}: {
  photos: GalleryPhoto[];
  title: string;
  band?: ReactNode;
  sample?: boolean;
  /** Eski ilan: fotoğraf hafif soluk. */
  dimmed?: boolean;
  placeholder?: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const current = photos[index] ?? photos[0];

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-mint-soft">
        {current ? (
          <Image
            key={current.id}
            src={current.src}
            alt={current.alt}
            fill
            priority={index === 0}
            unoptimized={current.unoptimized}
            sizes="(min-width: 1152px) 640px, (min-width: 768px) 56vw, 100vw"
            className={`object-cover ${dimmed ? "opacity-80 grayscale-[50%]" : ""}`}
          />
        ) : (
          placeholder
        )}
        {sample && (
          <span className="absolute right-3 top-3 rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-ink backdrop-blur-sm">
            Örnek ilan
          </span>
        )}
        {band && (
          <div
            role="status"
            className="absolute inset-x-0 bottom-0 flex items-center gap-2.5 bg-forest/90 px-5 py-4 text-lg font-bold text-white backdrop-blur-sm"
          >
            {band}
          </div>
        )}
      </div>

      {photos.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label={`${title} fotoğrafları`}>
          {photos.map((p, i) => (
            <li key={p.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Fotoğraf ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={`relative block aspect-[4/5] w-16 overflow-hidden rounded-xl outline-none transition focus-visible:ring-2 focus-visible:ring-green sm:w-20 ${
                  i === index ? "ring-2 ring-forest ring-offset-2" : "opacity-70 hover:opacity-100"
                }`}
              >
                <Image src={p.src} alt="" fill sizes="80px" unoptimized={p.unoptimized} className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
