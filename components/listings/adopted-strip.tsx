import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { districtName } from "@/lib/constants";
import { photoUrl } from "@/lib/storage";
import type { ListingSummary } from "@/lib/types";

/** "Yuvasını bulanlar": sahiplendirilen ilanlar, yatay kaydırılabilir küçük kartlar. */
export function AdoptedStrip({ listings }: { listings: ListingSummary[] }) {
  if (listings.length === 0) return null;
  return (
    <section aria-labelledby="yuvasini-bulanlar" className="mt-16 border-t border-forest/10 pt-12">
      <h2 id="yuvasini-bulanlar" className="text-2xl tracking-tight sm:text-3xl">
        Yuvasını bulanlar
      </h2>
      <p className="mt-1 text-ink-muted">Bu dostlarımız yeni ailelerine kavuştu.</p>
      <ul className="-mx-4 mt-6 flex snap-x gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">
        {listings.map((l) => (
          <li key={l.id} className="w-40 shrink-0 snap-start sm:w-44">
            <Link href={`/ilan/${l.id}`} className="group flex flex-col gap-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-green">
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-mint-soft">
                {l.cover_path && (
                  <Image
                    src={photoUrl(l.cover_path)}
                    alt={l.cover_alt || `${l.title} fotoğrafı`}
                    fill
                    sizes="176px"
                    className="object-cover opacity-80 saturate-[0.7] transition group-hover:opacity-95"
                  />
                )}
                <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-xs font-semibold text-forest backdrop-blur-sm">
                  <Heart className="size-3.5 fill-peach text-peach" strokeWidth={2} aria-hidden="true" />
                  Sahiplendirildi
                </span>
              </div>
              <div className="px-0.5">
                <p className="truncate font-semibold text-forest">{l.title}</p>
                <p className="truncate text-sm text-ink-muted">{districtName(l.district)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
