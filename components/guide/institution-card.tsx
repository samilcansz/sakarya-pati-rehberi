import type { ReactNode } from "react";
import { Globe, MapPin, Navigation, Phone } from "lucide-react";
import { districtName, INSTITUTION_TYPE_LABELS } from "@/lib/constants";
import { directionsUrl } from "@/lib/maps";
import { formatPhone, telHref } from "@/lib/phone";
import type { Institution } from "@/lib/types";

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

/** Yuvarlak ikon düğmesi; üzerine gelince / odakta küçük ipucu (tooltip) gösterir. */
function IconAction({
  href,
  label,
  tip,
  external = false,
  primary = false,
  children,
}: {
  href: string;
  label: string;
  tip: string;
  external?: boolean;
  primary?: boolean;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      aria-label={external ? `${label} (yeni sekmede açılır)` : label}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`group/act relative grid shrink-0 place-items-center rounded-full outline-none transition active:scale-95 focus-visible:ring-2 focus-visible:ring-green focus-visible:ring-offset-2 ${
        primary
          ? "size-12 bg-green text-white hover:bg-green-hover sm:size-10"
          : "size-11 border border-forest/15 text-forest hover:border-forest/40 hover:bg-mint-soft sm:size-10"
      }`}
    >
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-forest px-2 py-1 text-xs font-medium text-white opacity-0 transition-opacity group-hover/act:opacity-100 group-focus-visible/act:opacity-100"
      >
        {tip}
      </span>
    </a>
  );
}

/**
 * Kompakt kurum kartı: tür · ilçe, ad (en fazla 2 satır), tek satır adres (yol tarifi linki),
 * altta telefon + ikon düğmeleri (Ara, Yol tarifi, Web sitesi).
 */
export function InstitutionCard({ institution: i }: { institution: Institution }) {
  const directions = directionsUrl(i);
  const isClinic = i.type === "veteriner_klinigi";

  return (
    <article className="flex w-full flex-col rounded-[20px] border border-forest/10 bg-white p-4 shadow-[0_1px_2px_rgba(20,83,45,0.04)] transition hover:border-forest/30 motion-safe:hover:-translate-y-0.5 sm:p-5">
      <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-muted">
        <span className={isClinic ? "" : "font-semibold text-orange-700"}>{INSTITUTION_TYPE_LABELS[i.type]}</span>
        <span aria-hidden="true">·</span>
        <span>{districtName(i.district)}</span>
        {i.phone_label === "belediye_hatti" && (
          <span className="ml-1 rounded-full bg-mint-soft px-2 py-px text-[11px] font-semibold text-forest">
            Belediye hattı
          </span>
        )}
      </p>

      <h3 className="mt-1.5 line-clamp-2 font-display text-lg font-semibold leading-snug text-forest" title={i.name}>
        {i.name}
      </h3>

      {i.address &&
        (directions ? (
          <a
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            title={i.address}
            className="mt-1.5 flex min-w-0 items-center gap-1.5 text-sm text-ink-muted hover:text-forest hover:underline hover:underline-offset-4"
          >
            <MapPin className="size-4 shrink-0" {...ICON} />
            <span className="truncate">{i.address}</span>
            <span className="sr-only">(yol tarifi, yeni sekmede açılır)</span>
          </a>
        ) : (
          <p title={i.address} className="mt-1.5 flex min-w-0 items-center gap-1.5 text-sm text-ink-muted">
            <MapPin className="size-4 shrink-0" {...ICON} />
            <span className="truncate">{i.address}</span>
          </p>
        ))}

      <div className="mt-auto pt-3.5">
      <div className="flex items-center justify-between gap-3 border-t border-forest/10 pt-3">
        {i.phone ? (
          <a href={telHref(i.phone)} className="min-w-0 truncate font-semibold tabular-nums text-ink hover:text-forest">
            {formatPhone(i.phone)}
          </a>
        ) : (
          <span className="text-sm text-ink-muted">Telefon bilgisi yok</span>
        )}
        <div className="flex shrink-0 items-center gap-2">
          {i.phone && (
            <IconAction href={telHref(i.phone)} label={`Ara: ${i.name}`} tip="Ara" primary>
              <Phone className="size-5 sm:size-[18px]" {...ICON} />
            </IconAction>
          )}
          {directions && (
            <IconAction href={directions} label={`Yol tarifi: ${i.name}`} tip="Yol tarifi" external>
              <Navigation className="size-[18px]" {...ICON} />
            </IconAction>
          )}
          {i.website && (
            <IconAction href={i.website} label={`Web sitesi: ${i.name}`} tip="Web sitesi" external>
              <Globe className="size-[18px]" {...ICON} />
            </IconAction>
          )}
        </div>
      </div>
      </div>
    </article>
  );
}
