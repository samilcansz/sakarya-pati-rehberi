"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

export type FaqItem = { q: string; a: ReactNode };

/**
 * Sade akordeon: kutu yok, satırlar ince çizgilerle ayrılır; aynı anda tek soru açık.
 * Açılma yumuşak (yükseklik + saydamlık); prefers-reduced-motion açıksa animasyonsuz.
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const baseId = useId();

  return (
    <MotionConfig reducedMotion="user">
      <ul className="divide-y divide-mint border-y border-mint">
        {items.map((item, i) => {
          const isOpen = open === i;
          const buttonId = `${baseId}-q${i}`;
          const panelId = `${baseId}-a${i}`;
          return (
            <li key={item.q}>
              <h3>
                <button
                  type="button"
                  id={buttonId}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex min-h-16 w-full items-center justify-between gap-6 py-5 text-left font-display text-lg font-semibold text-forest outline-none transition-colors hover:text-green-hover focus-visible:underline focus-visible:decoration-green focus-visible:decoration-2 focus-visible:underline-offset-4 sm:text-xl"
                >
                  {item.q}
                  <PlusMinus open={isOpen} />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="max-w-[65ch] pb-6 pr-10 leading-relaxed text-[#4A5D52]">{item.a}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </MotionConfig>
  );
}

/** İnce artı; açılınca dikey çizgi dönerek kaybolur ve eksiye döner. */
function PlusMinus({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-5 shrink-0 text-forest"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3 10h14" />
      <path
        d="M10 3v14"
        className="origin-center transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: open ? "rotate(90deg)" : "rotate(0deg)", transformBox: "fill-box" }}
      />
    </svg>
  );
}
