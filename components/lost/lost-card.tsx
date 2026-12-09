import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { PawIcon } from "@/components/icons/paw";
import { districtName, SPECIES_LABELS, type LostKind } from "@/lib/constants";
import type { LostPostSummary } from "@/lib/data/lost-pets";
import { lostPetName, lostPostTitle } from "@/lib/lost";
import { LostPhoto } from "./lost-photo";

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

/** Fotoğraf üstündeki durum etiketi: KAYIP (dolu turuncu) / BULUNDU (dolu yeşil); küçük, büyük harf, beyaz yazı. */
export function LostKindLabel({ kind, size = "sm" }: { kind: LostKind; size?: "sm" | "lg" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full font-bold uppercase tracking-[0.08em] text-white ${
        kind === "kayip" ? "bg-[#EA580C]" : "bg-green"
      } ${size === "lg" ? "px-3.5 py-1 text-sm" : "px-2.5 py-0.5 text-xs"}`}
    >
      {kind === "kayip" ? "Kayıp" : "Bulundu"}
    </span>
  );
}

/** "Kedi · Serdivan, Kemalpaşa · 3 gün önce kayboldu" */
export function lostMeta(p: Pick<LostPostSummary, "species" | "district" | "neighborhood" | "event_relative">): string {
  const place = p.neighborhood ? `${districtName(p.district)}, ${p.neighborhood}` : districtName(p.district);
  return [SPECIES_LABELS[p.species], place, p.event_relative].join(" · ");
}

/**
 * Kayıp/bulundu kartı (/sahiplendirme kartıyla aynı dil): 4:5 fotoğraf, sol üstte durum etiketi, altta koyu geçiş
 * üstünde ad; fotoğrafın altında tek satır düz metin. Eski ilan soluk ve gri "Eski ilan" ibareli.
 */
export function LostCard({ post: p, priority = false }: { post: LostPostSummary; priority?: boolean }) {
  return (
    <Link
      href={`/kayip-ilanlari/${p.id}`}
      className="group flex flex-col gap-3 rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-green focus-visible:ring-offset-4"
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-peach-light">
        {p.cover_path ? (
          <LostPhoto
            path={p.cover_path}
            alt={`${lostPostTitle(p)} fotoğrafı`}
            fill
            priority={priority}
            sizes="(min-width: 1152px) 368px, (min-width: 1024px) 31vw, (min-width: 768px) 46vw, 92vw"
            className={`object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
              p.stale ? "opacity-80 grayscale-[60%]" : ""
            }`}
          />
        ) : (
          <div className="grid h-full place-items-center">
            <PawIcon className="size-16 text-peach" />
          </div>
        )}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-black/65 via-black/25 to-transparent" />

        <span className="absolute left-3 top-3">
          <LostKindLabel kind={p.kind} />
        </span>
        {p.is_sample && (
          <span className="absolute right-3 top-3 rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-ink backdrop-blur-sm">
            Örnek ilan
          </span>
        )}

        <h3 className="absolute inset-x-4 bottom-4 flex items-center gap-2 font-display text-2xl font-bold leading-tight text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.35)]">
          <span className="min-w-0 truncate">{lostPetName(p)}</span>
          <ArrowRight
            className="size-5 shrink-0 -translate-x-1 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
            {...ICON}
          />
        </h3>
      </div>
      <div className="flex flex-col gap-0.5 px-1">
        <p className="truncate text-[15px] text-ink">{lostMeta(p)}</p>
        {(p.clinic_name || p.stale) && (
          <p className="flex min-w-0 items-center gap-1.5 text-sm text-ink-muted">
            {p.clinic_name && (
              <>
                <BadgeCheck className="size-4 shrink-0 text-green-hover" {...ICON} />
                <span className="truncate">Onaylı klinik · {p.clinic_name}</span>
              </>
            )}
            {p.clinic_name && p.stale && <span aria-hidden="true">·</span>}
            {p.stale && <span className="shrink-0">Eski ilan</span>}
          </p>
        )}
      </div>
    </Link>
  );
}
