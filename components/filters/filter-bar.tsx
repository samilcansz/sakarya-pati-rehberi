"use client";

/**
 * Ortak filtre çubuğu (Veterinerler ve Sahiplendirme): tek parça, hap şeklinde arama çubuğu
 * (ilçe seçici | ayırıcı | arama | temizle) ve altında alt çizgili, sayılı sekmeler.
 * Sayfa kaydırılınca menünün altında yapışkan kalır. Durum (URL) sayfanın kabuğunda tutulur.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { UnderlineTabs } from "./underline-tabs";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import { ALL_DISTRICTS_LABEL, DISTRICTS, districtName, type DistrictSlug } from "@/lib/constants";

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;
const SEARCH_DEBOUNCE_MS = 350;

// ---------------------------------------------------------------------------
// İlçe seçici (özel açılır liste)
// ---------------------------------------------------------------------------
export function DistrictPicker({ value, onChange }: { value: DistrictSlug | null; onChange: (v: DistrictSlug | null) => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const options: { value: DistrictSlug | null; label: string }[] = [
    { value: null, label: ALL_DISTRICTS_LABEL },
    ...DISTRICTS.map((d) => ({ value: d.slug, label: d.name })),
  ];

  // Dışarı tıklayınca kapat.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Açılınca seçili seçeneğe odaklan.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const items = listRef.current?.querySelectorAll<HTMLElement>("[role=option]");
      const idx = Math.max(0, options.findIndex((o) => o.value === value));
      items?.[idx]?.focus();
    });
    return () => cancelAnimationFrame(frame);
    // options her render'da yeniden oluşur; yalnızca açılışta odaklan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };

  const onListKey = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[role=option]"));
    const i = items.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (e.key === "ArrowDown") next = Math.min(items.length - 1, i + 1);
    else if (e.key === "ArrowUp") next = Math.max(0, i - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      close(e.key === "Escape");
      return;
    }
    if (next >= 0) {
      e.preventDefault();
      items[next]?.focus();
    }
  };

  return (
    <div
      ref={rootRef}
      className="relative min-w-0"
      onBlur={(e) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`İlçe: ${value ? districtName(value) : ALL_DISTRICTS_LABEL}`}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="flex h-14 w-full items-center gap-2.5 rounded-full px-5 text-left outline-none transition-colors hover:bg-mint-soft focus-visible:ring-2 focus-visible:ring-green md:h-16"
      >
        <MapPin className="size-5 shrink-0 text-green" {...ICON} />
        <span className="min-w-0 flex-1 truncate font-semibold text-ink">
          {value ? districtName(value) : ALL_DISTRICTS_LABEL}
        </span>
        <ChevronDown className={`size-4 shrink-0 text-ink-muted transition-transform ${open ? "rotate-180" : ""}`} {...ICON} />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="İlçe seç"
          onKeyDown={onListKey}
          className="absolute left-0 top-full z-30 mt-2 max-h-80 w-full min-w-60 overflow-y-auto overscroll-contain rounded-[14px] border border-forest/10 bg-white p-1.5 shadow-[0_8px_24px_-6px_rgba(16,24,40,0.14)]"
        >
          {options.map((o) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value ?? "tumu"}
                role="option"
                aria-selected={selected}
                tabIndex={-1}
                onClick={() => {
                  onChange(o.value);
                  close();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onChange(o.value);
                    close();
                  }
                }}
                className={`flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-[10px] px-3 text-[15px] outline-none hover:bg-mint-soft focus:bg-mint-soft ${
                  selected ? "font-semibold text-forest" : "text-ink"
                }`}
              >
                {o.label}
                {selected && <Check className="size-4 text-green" {...ICON} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Arama kutusu durumu
// ---------------------------------------------------------------------------
/**
 * Arama kutusu yerel durumdadır (yazarken gecikmeli URL güncellemesi). URL dışarıdan değişirse
 * (ör. "Filtreleri temizle") kutu eşitlenir; kendi isteğimiz geri geldiğinde yazılan metin ezilmez.
 */
export function useSearchInput(urlQ: string, commit: (q: string) => void) {
  const [q, setQ] = useState(urlQ);
  const [syncedQ, setSyncedQ] = useState(urlQ);
  const [requestedQ, setRequestedQ] = useState(urlQ);
  if (urlQ !== syncedQ) {
    setSyncedQ(urlQ);
    if (urlQ !== requestedQ) {
      setQ(urlQ);
      setRequestedQ(urlQ);
    }
  }
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    q,
    /** Gecikmeli gönderim (yazarken). */
    change(value: string) {
      setQ(value);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setRequestedQ(value.trim());
        commit(value.trim());
      }, SEARCH_DEBOUNCE_MS);
    },
    /** Bekleyen gönderimi iptal eder; yeni URL isteğinde kullanılacak arama metnini döndürür. */
    take(next?: string) {
      clearTimeout(timer.current);
      if (next !== undefined) setQ(next);
      const value = (next ?? q).trim();
      setRequestedQ(value);
      return value;
    },
  };
}

// ---------------------------------------------------------------------------
// Filtre çubuğu
// ---------------------------------------------------------------------------
export type FilterTab<T extends string> = { value: T; label: string; count: number };

export function FilterBar<T extends string>({
  district,
  onDistrictChange,
  query,
  onQueryChange,
  onQuerySubmit,
  searchPlaceholder,
  hasFilters,
  onClear,
  tabs,
  selectedTab,
  onTabChange,
  tabsLabel,
  extra,
}: {
  district: DistrictSlug | null;
  onDistrictChange: (d: DistrictSlug | null) => void;
  query: string;
  onQueryChange: (q: string) => void;
  onQuerySubmit: () => void;
  searchPlaceholder: string;
  hasFilters: boolean;
  onClear: () => void;
  tabs: FilterTab<T>[];
  selectedTab: T;
  onTabChange: (t: T) => void;
  tabsLabel: string;
  /** Sekmelerin sağında (mobilde altında) ek seçim: tür açılır listesi, hizmet türü segmentleri vb. */
  extra?: ReactNode;
}) {
  const searchId = useId();
  return (
    // Yapışkan şerit: menünün (üstten 16 + 64 px) altında kalır.
    <section
      aria-label="Filtreler"
      className="sticky top-[5.5rem] z-20 border-b border-forest/10 bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/80"
    >
      <div className="mx-auto w-full max-w-6xl px-4 pt-3">
        <div className="flex flex-col rounded-[28px] border border-forest/10 bg-white shadow-[0_2px_6px_rgba(20,83,45,0.05),0_12px_28px_-12px_rgba(20,83,45,0.18)] md:flex-row md:items-center md:rounded-full">
          <div className="md:w-64 md:shrink-0">
            <DistrictPicker value={district} onChange={onDistrictChange} />
          </div>
          <span aria-hidden="true" className="mx-5 h-px bg-forest/10 md:mx-0 md:h-8 md:w-px" />
          <form
            role="search"
            className="relative flex min-w-0 flex-1 items-center"
            onSubmit={(e) => {
              e.preventDefault();
              onQuerySubmit();
            }}
          >
            <label htmlFor={searchId} className="sr-only">
              {searchPlaceholder}
            </label>
            <Search className="pointer-events-none absolute left-5 size-5 text-ink-muted" {...ICON} />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={searchPlaceholder}
              maxLength={80}
              autoComplete="off"
              enterKeyHint="search"
              className="h-14 w-full min-w-0 rounded-full bg-transparent pl-13 pr-16 text-ink outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green md:h-16 [&::-webkit-search-cancel-button]:hidden"
            />
            {hasFilters && (
              <button
                type="button"
                onClick={onClear}
                aria-label="Filtreleri temizle"
                title="Filtreleri temizle"
                className="absolute right-2 grid size-11 place-items-center rounded-full text-ink-muted transition hover:bg-mint-soft hover:text-forest focus-visible:ring-2 focus-visible:ring-green"
              >
                <X className="size-5" {...ICON} />
              </button>
            )}
          </form>
        </div>

        {/* Sekmeler: seçili koyu yeşil + 2 px alt çizgi; mobilde yatay kaydırılır. */}
        <div className="mt-1 flex flex-col md:flex-row md:items-center md:justify-between md:gap-6">
        <UnderlineTabs tabs={tabs} selected={selectedTab} onChange={onTabChange} label={tabsLabel} />
        {extra && <div className="flex shrink-0 flex-wrap items-center gap-3 pb-3 md:pb-0">{extra}</div>}
        </div>
      </div>
    </section>
  );
}
