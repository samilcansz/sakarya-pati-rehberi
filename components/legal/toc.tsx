"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

export type TocItem = { id: string; title: string };

/** Görünen bölümü izler: ekranın üst kısmına (menünün altına) en son giren bölüm aktiftir. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const sections = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    const update = () => {
      const line = 140; // menü + nefes payı
      let current = ids[0];
      for (const el of sections) if (el.getBoundingClientRect().top <= line) current = el.id;
      // Sayfanın sonuna gelindiyse son bölüm.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = ids[ids.length - 1];
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ids]);
  return active;
}

function TocLinks({ items, active, onNavigate }: { items: TocItem[]; active?: string; onNavigate?: () => void }) {
  return (
    <ol className="flex flex-col">
      {items.map((item, i) => {
        const isActive = item.id === active;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={onNavigate}
              aria-current={isActive ? "location" : undefined}
              className={`flex min-h-10 gap-3 border-l-2 py-2 pl-4 pr-2 text-[15px] leading-snug outline-none transition-colors focus-visible:ring-2 focus-visible:ring-green ${
                isActive ? "border-forest font-semibold text-forest" : "border-forest/10 text-ink-muted hover:border-forest/30 hover:text-forest"
              }`}
            >
              <span className="tabular-nums">{i + 1}.</span>
              {item.title}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** Masaüstü: solda yapışkan içindekiler (aktif bölüm vurgulu). */
export function DesktopToc({ items }: { items: TocItem[] }) {
  const active = useActiveSection(items.map((i) => i.id));
  return (
    <nav aria-label="İçindekiler" className="sticky top-28 hidden self-start lg:block">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">İçindekiler</p>
      <TocLinks items={items} active={active} />
    </nav>
  );
}

/** Mobil: üstte açılır liste. Bir bölüm seçilince kapanır. */
export function MobileToc({ items }: { items: TocItem[] }) {
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label="İçindekiler" className="lg:hidden">
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group rounded-2xl border border-forest/10">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold text-forest [&::-webkit-details-marker]:hidden">
          İçindekiler
          <ChevronDown className="size-5 transition-transform group-open:rotate-180 motion-reduce:transition-none" strokeWidth={2} aria-hidden="true" />
        </summary>
        <div className="px-2 pb-3">
          <TocLinks items={items} onNavigate={() => setOpen(false)} />
        </div>
      </details>
    </nav>
  );
}
