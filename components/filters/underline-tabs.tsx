"use client";

export type UnderlineTab<T extends string> = { value: T; label: string; count: number };

/**
 * Alt çizgili sayılı sekmeler (Veterinerler, ilan akışları, Haberler): seçili koyu yeşil + 2 px alt çizgi,
 * diğerleri gri; hap/kutu yok. Mobilde yatay kaydırılır.
 */
export function UnderlineTabs<T extends string>({
  tabs,
  selected,
  onChange,
  label,
  className = "",
}: {
  tabs: UnderlineTab<T>[];
  selected: T;
  onChange: (t: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`-mx-4 flex min-w-0 gap-6 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {tabs.map((t) => {
        const isSelected = selected === t.value;
        return (
          <button
            key={t.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(t.value)}
            className={`relative flex min-h-12 shrink-0 items-center gap-1.5 whitespace-nowrap text-[15px] outline-none transition-colors focus-visible:text-forest after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full ${
              isSelected ? "font-semibold text-forest after:bg-forest" : "text-ink-muted after:bg-transparent hover:text-forest"
            }`}
          >
            {t.label}
            <span className={`tabular-nums ${isSelected ? "text-forest/70" : "text-ink-muted/80"}`}>{t.count}</span>
          </button>
        );
      })}
    </div>
  );
}
