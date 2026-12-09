"use client";

/**
 * Ana sayfa "Yuva arayan dostlarımız" carousel'i. 21st.dev "CalendlyCarousel" (connected-carousel)
 * bileşeninden uyarlandı: ortada büyük aktif kart, yanlarda kenarı "ısırılmış" ince kartlar.
 *
 * - İlan sayısına göre yan kartlar: 1 → sadece aktif kart (otomatik oynatma yok); 2 → yalnızca sağda 1;
 *   3–4 → ±1; 5+ → masaüstünde ±2. Aynı ilan ekranda iki kez görünmez.
 * - Fare üstündeyken veya klavye odağı içerideyken durur; prefers-reduced-motion açıksa otomatik oynatma
 *   ve yay animasyonu yok.
 */
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type AdoptionCarouselItem = {
  id: string;
  /** Hayvanın adı (büyük başlık) */
  name: string;
  /** Açıklamanın ilk ~160 karakteri */
  quote: string;
  /** "Köpek · Yaklaşık 3 yaş · Adapazarı" */
  meta: string;
  clinic: string | null;
  image: string | null;
  alt: string;
  isSample: boolean;
  href: string;
};

type Tier = "mobile" | "tablet" | "desktop";
type Box = { w: number; h: number };
type Layout = { active: Box; ring1: Box & { gap: number }; ring2: (Box & { gap: number }) | null; stageH: number };

const SPRING = { type: "spring", stiffness: 220, damping: 26, mass: 0.75 } as const;
const INSTANT = { duration: 0 } as const;
const CARD_SHADOW = "shadow-[0_10px_30px_rgba(20,83,45,0.08),0_4px_12px_rgba(20,83,45,0.06)]";

function layoutFor(tier: Tier, vw: number): Layout {
  if (tier === "desktop") {
    return {
      active: { w: 762, h: 513 },
      ring1: { w: 105, h: 344, gap: 20 },
      ring2: { w: 74, h: 205, gap: 16 },
      stageH: 529,
    };
  }
  if (tier === "tablet") {
    const ring1 = { w: 100, h: 340, gap: 18 };
    const w = Math.min(640, vw - 2 * (ring1.w + ring1.gap) - 48);
    return { active: { w, h: 460 }, ring1, ring2: null, stageH: 476 };
  }
  const ring1 = { w: 60, h: 420, gap: 16 };
  return { active: { w: Math.min(400, vw - 56), h: 560 }, ring1, ring2: null, stageH: 576 };
}

export function AdoptionCarousel({
  items,
  autoPlayInterval = 6000,
  pauseOnHover = true,
}: {
  items: AdoptionCarouselItem[];
  autoPlayInterval?: number;
  pauseOnHover?: boolean;
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion() ?? false;
  const ids = { panel: useId(), tab: useId() };

  const progressRef = useRef<HTMLSpanElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const [page, setPage] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tier, setTier] = useState<Tier>("desktop");
  const [vw, setVw] = useState(1280);
  // Ekran genişliği ölçülene kadar sahne gizli: mobilde masaüstü ölçüleri bir an görünmesin.
  const [measured, setMeasured] = useState(false);

  const total = items.length;
  const activeIndex = ((page % total) + total) % total;
  const layout = layoutFor(tier, vw);

  // Kaç yan kart: aynı ilan iki kez görünmesin.
  const maxSide = total <= 1 ? 0 : tier === "desktop" && total >= 5 ? 2 : 1;
  const isVisible = (offset: number) => Math.abs(offset) <= maxSide && !(total === 2 && offset === -1);

  const playing = total > 1 && !reduceMotion && !(pauseOnHover && hovered) && !focused;

  useEffect(() => {
    const onResize = () => {
      const width = window.innerWidth;
      setVw(width);
      setTier(width < 768 ? "mobile" : width < 1240 ? "tablet" : "desktop");
      setMeasured(true);
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const setProgress = (ratio: number) => {
    if (progressRef.current) progressRef.current.style.transform = `scaleX(${ratio})`;
  };

  // Otomatik oynatma: ilerleme çubuğu her karede DOM'da güncellenir (bileşen yeniden çizilmez).
  useEffect(() => {
    if (!playing) {
      lastTimeRef.current = null;
      return;
    }
    const step = (time: number) => {
      if (lastTimeRef.current === null) lastTimeRef.current = time;
      elapsedRef.current += time - lastTimeRef.current;
      lastTimeRef.current = time;
      if (elapsedRef.current >= autoPlayInterval) {
        elapsedRef.current = 0;
        lastTimeRef.current = null;
        setProgress(0);
        setPage((p) => p + 1);
        return;
      }
      setProgress(elapsedRef.current / autoPlayInterval);
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      lastTimeRef.current = null;
    };
  }, [page, playing, autoPlayInterval]);

  const go = useCallback((delta: number) => {
    elapsedRef.current = 0;
    lastTimeRef.current = null;
    setProgress(0);
    setPage((p) => p + delta);
  }, []);

  const selectTab = (index: number) => {
    let diff = index - activeIndex;
    if (diff > total / 2) diff -= total;
    else if (diff < -total / 2) diff += total;
    if (diff) go(diff);
  };

  const onCardClick = (event: MouseEvent<HTMLDivElement>, offset: number, href: string) => {
    if (offset !== 0) return go(offset);
    if ((event.target as HTMLElement).closest("a")) return; // "İlanı gör" bağlantısı kendi gider
    router.push(href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (total < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    }
  };

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
  };

  /** Kartın konumu ve boyutu (merkeze göre). */
  const variant = (offset: number) => {
    const { active, ring1, ring2 } = layout;
    const side = Math.abs(offset);
    const dir = Math.sign(offset);
    if (offset === 0) return { x: -active.w / 2, y: -active.h / 2, width: active.w, height: active.h, opacity: 1 };

    const r1x = dir < 0 ? -active.w / 2 - ring1.gap - ring1.w : active.w / 2 + ring1.gap;
    if (side === 1 && isVisible(offset)) return { x: r1x, y: -ring1.h / 2, width: ring1.w, height: ring1.h, opacity: 1 };
    if (side === 2 && ring2 && isVisible(offset)) {
      const x = dir < 0 ? r1x - ring2.gap - ring2.w : r1x + ring1.w + ring2.gap;
      return { x, y: -ring2.h / 2, width: ring2.w, height: ring2.h, opacity: 1 };
    }
    // Görünmeyen: son görünen halkanın biraz dışında, saydam (giriş/çıkış animasyonu için).
    const far = active.w / 2 + ring1.gap + ring1.w + (ring2 ? ring2.gap + ring2.w : 0) + 140;
    const h = ring2?.h ?? ring1.h;
    return { x: dir < 0 ? -far - 74 : far, y: -h / 2, width: 74, height: h, opacity: 0 };
  };

  const offsets = total <= 1 ? [0] : Array.from({ length: (maxSide + 1) * 2 + 1 }, (_, i) => i - (maxSide + 1));
  const transition = reduceMotion ? INSTANT : SPRING;

  return (
    <div
      role="region"
      aria-roledescription="kaydırmalı galeri"
      aria-label="Sahiplendirme ilanları"
      tabIndex={total > 1 ? 0 : -1}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={onBlur}
      className="relative mx-auto flex w-full max-w-[1240px] select-none flex-col items-center overflow-hidden py-2 outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
    >
      <div
        id={ids.panel}
        role="tabpanel"
        aria-labelledby={total > 1 ? `${ids.tab}-${activeIndex}` : undefined}
        aria-live={playing ? "off" : "polite"}
        className={cn("relative flex w-full items-center justify-center transition-opacity duration-300", !measured && "opacity-0")}
        style={{ height: layout.stageH }}
      >
        {offsets.map((offset) => {
          const virtualIndex = page + offset;
          const item = items[((virtualIndex % total) + total) % total];
          const isActive = offset === 0;
          const shown = isActive || isVisible(offset);
          const notch = !isActive && shown ? (Math.abs(offset) === 1 ? "large" : "small") : null;

          return (
            <motion.div
              key={virtualIndex}
              initial={false}
              animate={variant(offset)}
              transition={transition}
              aria-hidden={isActive ? undefined : true}
              onClick={(e) => onCardClick(e, offset, item.href)}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                zIndex: isActive ? 0 : 10,
                pointerEvents: shown ? "auto" : "none",
              }}
              className={cn("cursor-pointer rounded-[28px] bg-white sm:rounded-[32px]", CARD_SHADOW)}
            >
              {notch && <Notch side={offset < 0 ? "left" : "right"} size={notch} />}

              <div className="relative size-full overflow-hidden" style={{ borderRadius: "inherit" }}>
                {/* Yan kart görünümü: sadece fotoğraf */}
                <motion.div
                  initial={false}
                  animate={{ opacity: isActive ? 0 : 1 }}
                  transition={reduceMotion ? INSTANT : { duration: 0.22, ease: "easeOut" }}
                  className="absolute inset-0 p-2"
                >
                  <div className="relative size-full overflow-hidden rounded-[20px] bg-mint-soft sm:rounded-[24px]">
                    {item.image && (
                      <Image src={item.image} alt="" fill sizes="110px" draggable={false} className="object-cover" />
                    )}
                  </div>
                </motion.div>

                {/* Aktif kart içeriği: sabit boyutlu kutu, kart büyürken metin yeniden akmaz */}
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{ width: layout.active.w, height: layout.active.h }}
                  inert={!isActive}
                >
                  <motion.div
                    initial={false}
                    animate={{ opacity: isActive ? 1 : 0, x: isActive ? 0 : offset < 0 ? -822 : 822 }}
                    transition={transition}
                    className="flex size-full flex-col-reverse gap-4 p-4 sm:p-5 md:flex-row md:gap-6 md:p-6 lg:p-7"
                  >
                    <ActiveText item={item} />
                    <div className="relative h-[220px] w-full shrink-0 overflow-hidden rounded-[18px] bg-mint-soft sm:rounded-[22px] md:h-full md:w-[clamp(200px,42%,330px)]">
                      {item.image && (
                        <Image
                          src={item.image}
                          alt={item.alt}
                          fill
                          sizes="(min-width: 768px) 330px, 100vw"
                          draggable={false}
                          className="object-cover"
                        />
                      )}
                      {item.isSample && (
                        <span className="absolute left-3 top-3 rounded-md bg-white/80 px-2 py-0.5 text-xs font-semibold text-forest backdrop-blur-sm">
                          Örnek ilan
                        </span>
                      )}
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {total > 1 && (
        <div role="tablist" aria-label="İlanlar" className="mt-3 flex items-center gap-0.5">
          {items.map((item, index) => {
            const selected = index === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`${ids.tab}-${index}`}
                aria-controls={ids.panel}
                aria-selected={selected}
                aria-label={`İlan ${index + 1}: ${item.name}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(index)}
                // Dokunma hedefi 44 px yüksek; görünen çubuk ince kalır.
                className="group grid h-11 place-items-center rounded-md px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-forest"
              >
                <span
                  className={cn(
                    "block h-2 overflow-hidden rounded-[3px] bg-mint transition-[width] duration-300 ease-out",
                    selected ? "w-20" : "w-2 group-hover:bg-forest/25",
                  )}
                >
                  {selected && (
                    <span
                      ref={progressRef}
                      className="block h-full rounded-[3px] bg-green"
                      style={{ transformOrigin: "0% 50%", transform: `scaleX(${reduceMotion ? 1 : 0})` }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ActiveText({ item }: { item: AdoptionCarouselItem }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 py-1">
      <h3 className="font-display text-3xl font-bold leading-tight tracking-tight text-forest md:text-4xl lg:text-5xl" title={item.name}>
        {item.name}
      </h3>

      <p className="my-auto line-clamp-4 font-sans text-[15px] italic leading-snug text-forest/85 md:line-clamp-none md:text-lg">
        “{item.quote}”
      </p>

      <div className="flex flex-col items-start gap-3">
        <div className="flex min-w-0 max-w-full flex-col items-start">
          <span className="inline-flex w-fit max-w-full items-center rounded-[4px] bg-mint px-2.5 py-1 text-xs font-semibold text-forest">
            <span className="truncate">{item.meta}</span>
          </span>
          {item.clinic && (
            <>
              <span aria-hidden="true" className="relative z-10 -my-px flex h-1.5 shrink-0 items-center px-3 text-mint">
                <svg className="block shrink-0 fill-current" preserveAspectRatio="none" viewBox="0 -2 14 12" width="14" height="10">
                  <path d="M0 -2 V0 C0 0 5.09091 0.49688 5.09091 4 C5.09091 7.50312 0 8 0 8 V10 H14 V8 C14 8 8.90909 7.50312 8.90909 4 C8.90909 0.49688 14 0 14 0 V-2 Z" />
                </svg>
              </span>
              <span className="inline-flex w-fit max-w-full items-center rounded-[4px] bg-mint px-2.5 py-1 text-xs font-medium text-[#3F6212]">
                <span className="truncate" title={item.clinic}>
                  {item.clinic}
                </span>
              </span>
            </>
          )}
        </div>
        <Link
          href={item.href}
          className="group inline-flex min-h-11 items-center gap-1.5 font-semibold text-forest underline decoration-forest/30 decoration-2 underline-offset-4 hover:decoration-forest"
        >
          İlanı gör<span className="sr-only">: {item.name}</span>
          <ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5" strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

/** Yan kartın aktif karta bakan kenarındaki "ısırık" bağlantısı (kartla aynı renk). */
function Notch({ side, size }: { side: "left" | "right"; size: "large" | "small" }) {
  const large = size === "large";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 z-[100] my-auto flex items-center text-white"
      style={{
        width: large ? 22 : 18,
        height: large ? 42 : 28,
        ...(side === "left" ? { left: "calc(100% - 1px)" } : { right: "calc(100% - 1px)" }),
      }}
    >
      <svg viewBox={large ? "0 0 20 37.3338" : "0 0 16 28"} preserveAspectRatio="none" className="block size-full overflow-visible fill-current">
        <path
          d={
            large
              ? "M0 0C0 0 1.2422 13.5759 10 13.5759C18.7578 13.5759 20 0 20 0V37.3338C20 37.3338 18.7578 23.7578 10 23.7578C1.2422 23.7578 0 37.3338 0 37.3338V0Z"
              : "M0 0C0 0 0.993759 10.1818 8 10.1818C15.0062 10.1818 16 0 16 0V28C16 28 15.0062 17.8182 8 17.8182C0.993759 17.8182 0 28 0 28V0Z"
          }
        />
      </svg>
    </div>
  );
}
