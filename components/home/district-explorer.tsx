"use client";

import Link from "next/link";
import { useId, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowRight, Phone } from "lucide-react";
import map from "@/data/geo/sakarya-ilceler.json";
import { DISTRICTS, INSTITUTION_TYPE_LABELS, type DistrictSlug } from "@/lib/constants";
import type { DistrictOverview } from "@/lib/data/institutions";
import { formatPhone, telHref } from "@/lib/phone";

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

type MapDistrict = { slug: DistrictSlug; name: string; d: string; lx: number; ly: number; labelMax: number };
const MAP = map as { width: number; height: number; districts: MapDistrict[] };

/** Kurum sayısına göre 4 ton (düşük doygunlukta yeşil); 0 kurum açık gri. */
export const TONES = [
  { min: 16, fill: "#4D9B6A", label: "16+" },
  { min: 8, fill: "#7DBB93", label: "8–15" },
  { min: 4, fill: "#AED8BC", label: "4–7" },
  { min: 1, fill: "#D6EDDD", label: "1–3" },
] as const;
export const EMPTY_FILL = "#E7E5E4";
const SELECTED_FILL = "#14532D";

export function toneFor(total: number): string {
  return TONES.find((t) => total >= t.min)?.fill ?? EMPTY_FILL;
}

// Etiket boyutu (viewBox birimi; SVG içinde CSS px = kullanıcı birimi): mobilde harita küçük göründüğü için daha büyük.
const LABEL_MOBILE = 30;
const LABEL_DESKTOP = 18;

const DEFAULT_DISTRICT: DistrictSlug = "adapazari";

type Hover = { slug: DistrictSlug; x: number; y: number };

export function DistrictExplorer({ overview }: { overview: Record<DistrictSlug, DistrictOverview> }) {
  const [selected, setSelected] = useState<DistrictSlug>(DEFAULT_DISTRICT);
  const [hover, setHover] = useState<Hover | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const ids = { select: useId(), panel: useId(), title: useId() };

  const total = (slug: DistrictSlug) => overview[slug].clinics + overview[slug].shelters;
  const selectedDistrict = MAP.districts.find((d) => d.slug === selected)!;

  // Tooltip konumu: imleç (fare) veya klavye odağında ilçenin etiket noktası.
  const pointerHover = (e: PointerEvent<SVGPathElement>, slug: DistrictSlug) => {
    if (e.pointerType === "touch") return; // dokunmada tooltip yok, dokunuş seçer
    const box = boxRef.current?.getBoundingClientRect();
    if (box) setHover({ slug, x: e.clientX - box.left, y: e.clientY - box.top });
  };
  const focusHover = (e: FocusEvent<SVGPathElement>, district: MapDistrict) => {
    const box = boxRef.current?.getBoundingClientRect();
    const svg = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (!box || !svg) return;
    const s = svg.width / MAP.width;
    setHover({ slug: district.slug, x: svg.left - box.left + district.lx * s, y: svg.top - box.top + district.ly * s });
  };
  const onKey = (e: KeyboardEvent<SVGPathElement>, slug: DistrictSlug) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSelected(slug);
    }
  };

  const hovered = hover && MAP.districts.find((d) => d.slug === hover.slug);

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-10 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start lg:gap-16">
        {/* Harita */}
        <div className="flex flex-col gap-4">
          <div ref={boxRef} className="relative">
            <svg
              viewBox={`0 0 ${MAP.width} ${MAP.height}`}
              className="h-auto w-full touch-manipulation select-none"
              role="group"
              aria-label="Sakarya ilçe haritası. Bir ilçe seçerek oradaki kurumları gör."
            >
              {MAP.districts.map((d) => {
                const isSelected = d.slug === selected;
                const n = total(d.slug);
                return (
                  <path
                    key={d.slug}
                    d={d.d}
                    role="button"
                    tabIndex={0}
                    aria-label={`${d.name}, ${n} kurum`}
                    aria-pressed={isSelected}
                    fill={isSelected ? SELECTED_FILL : toneFor(n)}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    className="cursor-pointer outline-none transition-[filter,fill] duration-200 hover:brightness-[0.93] focus-visible:brightness-[0.93] focus-visible:[stroke-width:3] focus-visible:[stroke:#1C1917]"
                    onClick={() => setSelected(d.slug)}
                    onKeyDown={(e) => onKey(e, d.slug)}
                    onPointerMove={(e) => pointerHover(e, d.slug)}
                    onPointerLeave={() => setHover(null)}
                    onFocus={(e) => focusHover(e, d)}
                    onBlur={() => setHover(null)}
                  />
                );
              })}
              {/* Seçili ilçenin ince turuncu kenarlığı en üstte (komşu sınırların altında kalmasın). */}
              <path
                d={selectedDistrict.d}
                fill="none"
                stroke="#F97316"
                strokeWidth={2}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
              <g aria-hidden="true" pointerEvents="none" className="font-sans">
                {MAP.districts.map((d) => {
                  const active = d.slug === selected || d.slug === hover?.slug;
                  // Sığmayan küçük ilçelerin etiketi sadece hover/odak/seçimde görünür.
                  const hide = active
                    ? ""
                    : `${d.labelMax < LABEL_MOBILE ? "max-md:hidden" : ""} ${d.labelMax < LABEL_DESKTOP ? "md:hidden" : ""}`;
                  return (
                    <text
                      key={d.slug}
                      x={d.lx}
                      y={d.ly}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className={`text-[30px] md:text-[18px] ${d.slug === selected ? "fill-white font-semibold" : "fill-ink"} ${hide}`}
                    >
                      {d.name}
                    </text>
                  );
                })}
              </g>
            </svg>

            {hover && hovered && (
              <div
                role="presentation"
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-lg bg-ink px-3 py-1.5 text-sm text-white shadow-soft"
                style={{ left: hover.x, top: hover.y }}
              >
                <span className="font-semibold">{hovered.name}</span> · {overview[hover.slug].clinics} klinik ·{" "}
                {overview[hover.slug].shelters} barınak
              </div>
            )}
          </div>

          {/* Ekran okuyucu için haritanın metin karşılığı */}
          <ul className="sr-only">
            {DISTRICTS.map((d) => (
              <li key={d.slug}>
                {d.name}: {overview[d.slug].clinics} veteriner kliniği, {overview[d.slug].shelters} barınak ve bakımevi
              </li>
            ))}
          </ul>

          <Legend />
        </div>

        {/* Seçim listesi (mobil) + panel */}
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-2 md:hidden">
            <label htmlFor={ids.select} className="text-sm font-semibold text-ink">
              İlçe seç
            </label>
            <select
              id={ids.select}
              value={selected}
              onChange={(e) => setSelected(e.target.value as DistrictSlug)}
              aria-controls={ids.panel}
              className="min-h-12 w-full rounded-xl border border-forest/20 bg-white px-4 text-base text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/30"
            >
              {DISTRICTS.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name} ({total(d.slug)} kurum)
                </option>
              ))}
            </select>
          </div>

          <div id={ids.panel} aria-live="polite" aria-atomic="true" className="md:pt-2">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selected}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
              >
                <DistrictPanel slug={selected} name={selectedDistrict.name} data={overview[selected]} titleId={ids.title} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

function Legend() {
  return (
    <div className="flex flex-col gap-2 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Kurum sayısı:</span>
        {[...TONES].reverse().map((t) => (
          <span key={t.label} className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-sm" style={{ backgroundColor: t.fill }} aria-hidden="true" />
            {t.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-sm" style={{ backgroundColor: EMPTY_FILL }} aria-hidden="true" />
          Kayıt yok
        </span>
      </div>
      <p className="text-xs">
        Harita verisi ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-forest"
        >
          OpenStreetMap katkıcıları
          <span className="sr-only"> (yeni sekmede açılır)</span>
        </a>
      </p>
    </div>
  );
}

function DistrictPanel({ slug, name, data, titleId }: { slug: DistrictSlug; name: string; data: DistrictOverview; titleId: string }) {
  const empty = data.clinics + data.shelters === 0;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="text-4xl tracking-tight sm:text-5xl">
          {name}
        </h3>
        {!empty && (
          <p className="text-ink-muted">
            {data.clinics} veteriner kliniği · {data.shelters} barınak ve bakımevi
          </p>
        )}
      </div>

      {empty ? (
        <>
          <p className="border-y border-forest/10 py-4 text-ink-muted">Bu ilçe için henüz doğrulanmış kayıt yok.</p>
          <PanelLink href="/rehber">Tüm ilçeleri gör</PanelLink>
        </>
      ) : (
        <>
          <ul className="divide-y divide-forest/10 border-y border-forest/10">
            {data.top.map((i) => (
              <li key={i.id} className="flex items-center gap-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug text-ink">{i.name}</p>
                  <p className="truncate text-sm text-ink-muted">
                    {INSTITUTION_TYPE_LABELS[i.type]}
                    {i.address && <> · {i.address}</>}
                  </p>
                </div>
                {i.phone && (
                  <a
                    href={telHref(i.phone)}
                    aria-label={`${i.name}: ara, ${formatPhone(i.phone)}`}
                    title={formatPhone(i.phone)}
                    className="grid size-11 shrink-0 place-items-center rounded-full text-forest transition hover:bg-mint focus-visible:bg-mint"
                  >
                    <Phone className="size-[18px]" {...ICON} />
                  </a>
                )}
              </li>
            ))}
          </ul>
          <PanelLink href={`/rehber?ilce=${slug}`}>
            Tüm kurumları gör<span className="sr-only"> ({name})</span>
          </PanelLink>
        </>
      )}
    </section>
  );
}

function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-11 items-center gap-1.5 self-start font-semibold text-forest underline decoration-forest/30 decoration-2 underline-offset-4 hover:decoration-forest"
    >
      {children}
      <ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5" {...ICON} />
    </Link>
  );
}

/** Veri gelene kadar: aynı harita, tek tonda. */
export function DistrictMapSkeleton() {
  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16" aria-hidden="true">
      <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`} className="h-auto w-full motion-safe:animate-pulse">
        {MAP.districts.map((d) => (
          <path key={d.slug} d={d.d} fill="#DCEFE2" stroke="#FFFFFF" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <div className="flex flex-col gap-4 md:pt-2">
        <div className="h-12 w-2/3 rounded-lg bg-mint motion-safe:animate-pulse" />
        <div className="h-5 w-1/2 rounded bg-mint motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
