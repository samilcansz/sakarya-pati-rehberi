"use client";

import { useId } from "react";
import { ChevronDown } from "lucide-react";

/** Filtre çubuğunda küçük açılır seçim (ör. hayvan türü). Yerel <select>: klavye ve ekran okuyucu desteği hazır. */
export function CompactSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: { value: T | null; label: string }[];
  onChange: (v: T | null) => void;
}) {
  const id = useId();
  return (
    <div className="relative inline-flex items-center">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ""}
        onChange={(e) => onChange((options.find((o) => (o.value ?? "") === e.target.value)?.value ?? null) as T | null)}
        className={`h-10 appearance-none rounded-full border bg-white pl-4 pr-9 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-green ${
          value ? "border-forest/40 font-semibold text-forest" : "border-forest/15 text-ink-muted hover:border-forest/30"
        }`}
      >
        {options.map((o) => (
          <option key={o.label} value={o.value ?? ""}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-ink-muted" strokeWidth={2} aria-hidden="true" />
    </div>
  );
}

/** Yatay ince segment seçici (ör. hizmet türü). */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: { value: T | null; label: string }[];
  onChange: (v: T | null) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex max-w-[calc(100%+2rem)] overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:max-w-none md:px-0 [&::-webkit-scrollbar]:hidden"
    >
      <div className="flex shrink-0 rounded-full border border-forest/15 bg-white p-0.5">
        {options.map((o) => {
          const selected = value === o.value;
          return (
            <button
              key={o.label}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(o.value)}
              className={`h-9 whitespace-nowrap rounded-full px-3.5 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-green ${
                selected ? "bg-forest font-semibold text-white" : "text-ink-muted hover:text-forest"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
