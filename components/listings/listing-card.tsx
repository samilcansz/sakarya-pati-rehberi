import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Scissors, ShieldCheck } from "lucide-react";
import { listingMeta } from "@/lib/listing-meta";
import { photoUrl } from "@/lib/storage";
import type { ListingSummary } from "@/lib/types";

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;
const CHIP = "inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-forest backdrop-blur-sm";

/**
 * Sahiplendirme kartı: 4:5 fotoğraf kartın ana gövdesidir; altta koyu geçiş üstünde hayvanın adı.
 * Fotoğrafın altında (arka plansız) tek satır özet ve klinik adı. Tüm kart ilan detayına gider.
 */
export function ListingCard({ listing: l, priority = false }: { listing: ListingSummary; priority?: boolean }) {
  return (
    <Link href={`/ilan/${l.id}`} className="group flex flex-col gap-3 rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-green focus-visible:ring-offset-4">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-mint-soft">
        {l.cover_path && (
          <Image
            src={photoUrl(l.cover_path)}
            alt={l.cover_alt || `${l.title} fotoğrafı`}
            fill
            priority={priority}
            sizes="(min-width: 1152px) 368px, (min-width: 1024px) 31vw, (min-width: 768px) 46vw, 92vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        )}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-black/65 via-black/25 to-transparent" />

        {l.is_sample && (
          <span className="absolute left-3 top-3 rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-ink backdrop-blur-sm">
            Örnek ilan
          </span>
        )}
        {(l.vaccinated === "evet" || l.neutered === "evet") && (
          <span className="absolute right-3 top-3 flex flex-col items-end gap-1.5">
            {l.vaccinated === "evet" && (
              <span className={CHIP}>
                <ShieldCheck className="size-3.5" {...ICON} />
                Aşılı
              </span>
            )}
            {l.neutered === "evet" && (
              <span className={CHIP}>
                <Scissors className="size-3.5" {...ICON} />
                Kısır
              </span>
            )}
          </span>
        )}

        <h3 className="absolute inset-x-4 bottom-4 flex items-center gap-2 font-display text-2xl font-bold leading-tight text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.35)]">
          <span className="min-w-0 truncate">{l.title}</span>
          <ArrowRight
            className="size-5 shrink-0 -translate-x-1 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
            {...ICON}
          />
        </h3>
      </div>
      <div className="flex flex-col gap-0.5 px-1">
        <p className="truncate text-[15px] text-ink">{listingMeta(l)}</p>
        {l.clinic_name && <p className="truncate text-sm text-ink-muted">{l.clinic_name}</p>}
      </div>
    </Link>
  );
}
