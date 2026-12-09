import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { districtName, SERVICE_TYPE_LABELS, type ServiceKind } from "@/lib/constants";
import type { ServicePostSummary } from "@/lib/data/service-posts";
import { scheduleText } from "@/lib/service";
import { ServicePhoto } from "./service-photo";
import { ServiceVisual } from "./service-visual";

/** "Hizmet veriyor" (yeşil metin) / "Bakıcı arıyor" (turuncu metin). Açık zeminde AA için koyu tonlar. */
export const SERVICE_KIND_TEXT: Record<ServiceKind, { label: string; className: string }> = {
  veren: { label: "Hizmet veriyor", className: "text-green-hover" },
  arayan: { label: "Bakıcı arıyor", className: "text-[#C2410C]" },
};

/**
 * Yatay iş ilanı kartı (masaüstünde 2 sütun): solda kare fotoğraf (yoksa hizmet türü ikonlu açık yeşil alan),
 * sağda "Köpek gezdirme · Serdivan", başlık, "zaman · ücret", ilan tipi ve klinikse "Onaylı klinik".
 */
export function ServiceCard({ post: p, priority = false }: { post: ServicePostSummary; priority?: boolean }) {
  const kind = SERVICE_KIND_TEXT[p.kind];
  return (
    <Link
      href={`/is-ilanlari/${p.id}`}
      className="group flex h-full gap-4 rounded-[24px] border border-forest/10 bg-white p-3 outline-none transition hover:border-forest/25 focus-visible:ring-2 focus-visible:ring-green sm:gap-5"
    >
      <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-[18px] sm:w-40">
        {p.cover_path ? (
          <ServicePhoto
            path={p.cover_path}
            alt={`${p.title} fotoğrafı`}
            fill
            sizes="160px"
            preload={priority}
            className={`object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
              p.stale ? "opacity-80 grayscale-[60%]" : ""
            }`}
          />
        ) : (
          <ServiceVisual type={p.service_type} className={p.stale ? "opacity-70" : ""} />
        )}
        {p.is_sample && (
          <span className="absolute left-2 top-2 rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-ink backdrop-blur-sm">
            Örnek ilan
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 py-1 pr-1">
        <p className="truncate text-sm text-ink-muted">
          {SERVICE_TYPE_LABELS[p.service_type]} · {districtName(p.district)}
        </p>
        <h3 className="line-clamp-2 font-display text-lg font-semibold leading-snug text-forest sm:text-xl" title={p.title}>
          {p.title}
        </h3>
        <p className="truncate text-[15px] text-ink">
          {[scheduleText(p), p.price_text?.trim()].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-sm">
          <span className={`font-semibold ${kind.className}`}>{kind.label}</span>
          {p.clinic_name && (
            <span className="inline-flex min-w-0 items-center gap-1 text-ink-muted">
              <BadgeCheck className="size-4 shrink-0 text-green-hover" strokeWidth={2} aria-hidden="true" />
              <span className="truncate">Onaylı klinik</span>
            </span>
          )}
          {p.stale && <span className="text-ink-muted">Eski ilan</span>}
        </p>
      </div>
    </Link>
  );
}
