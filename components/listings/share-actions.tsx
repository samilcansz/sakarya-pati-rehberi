"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;
const BUTTON =
  "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-forest/15 px-4 text-sm font-semibold text-forest transition hover:border-forest/40 hover:bg-mint-soft active:scale-95";

/** İkincil paylaşım düğmeleri: WhatsApp'ta paylaş + bağlantıyı kopyala. */
export function ShareActions({ whatsappHref, url }: { whatsappHref: string; url: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <div className="flex gap-2">
      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={BUTTON}>
        <Share2 className="size-4" {...ICON} />
        WhatsApp&apos;ta paylaş
        <span className="sr-only">(yeni sekmede açılır)</span>
      </a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setState("copied");
          } catch {
            setState("failed");
          }
          setTimeout(() => setState("idle"), 2500);
        }}
        className={BUTTON}
      >
        {state === "copied" ? <Check className="size-4 text-green" {...ICON} /> : <Link2 className="size-4" {...ICON} />}
        <span aria-live="polite">
          {state === "copied" ? "Kopyalandı" : state === "failed" ? "Kopyalanamadı" : "Bağlantıyı kopyala"}
        </span>
      </button>
    </div>
  );
}
