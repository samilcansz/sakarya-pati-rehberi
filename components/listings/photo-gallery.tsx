"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PawIcon } from "@/components/icons/paw";

type Photo = { id: string; src: string; alt: string; unoptimized?: boolean };

/** Kaydırmalı fotoğraf galerisi (scroll-snap). Dokunmatikte parmakla, masaüstünde oklarla gezilir. */
export function PhotoGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  if (photos.length === 0) {
    return (
      <div className="grid aspect-[4/3] w-full place-items-center rounded-3xl bg-peach-light">
        <PawIcon className="size-20 text-peach" />
      </div>
    );
  }

  const go = (to: number) => {
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(photos.length - 1, to));
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  return (
    <section aria-roledescription="galeri" aria-label={`${title} fotoğrafları`} className="relative">
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        className="flex aspect-[4/3] w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-3xl bg-peach-light shadow-soft [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        tabIndex={0}
      >
        {photos.map((p, i) => (
          <figure
            key={p.id}
            className="relative h-full w-full shrink-0 snap-center"
            aria-roledescription="fotoğraf"
            aria-label={`${i + 1} / ${photos.length}`}
          >
            <Image
              src={p.src}
              alt={p.alt}
              fill
              sizes="(min-width: 768px) 60vw, 100vw"
              className="object-cover"
              preload={i === 0}
              unoptimized={p.unoptimized}
            />
          </figure>
        ))}
      </div>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-forest shadow-soft transition hover:bg-card active:scale-95 disabled:opacity-0"
          >
            <ChevronLeft className="size-6" strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">Önceki fotoğraf</span>
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={index === photos.length - 1}
            className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-forest shadow-soft transition hover:bg-card active:scale-95 disabled:opacity-0"
          >
            <ChevronRight className="size-6" strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">Sonraki fotoğraf</span>
          </button>
          <div className="mt-3 flex justify-center gap-2" aria-hidden="true">
            {photos.map((p, i) => (
              <span
                key={p.id}
                className={`h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-forest" : "w-2.5 bg-mint"}`}
              />
            ))}
          </div>
          <p className="sr-only" aria-live="polite">
            Fotoğraf {index + 1} / {photos.length}
          </p>
        </>
      )}
    </section>
  );
}
