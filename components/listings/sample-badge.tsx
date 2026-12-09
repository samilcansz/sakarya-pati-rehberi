import { Sparkles } from "lucide-react";

/** "Örnek ilan" rozeti: belirgin ama sevimli, kesik çizgili kenarlık. */
export function SampleBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border-2 border-dashed border-forest bg-peach-light px-3 py-1 text-sm font-bold text-ink ${className}`}
    >
      <Sparkles className="size-4 text-forest" strokeWidth={2} aria-hidden="true" />
      Örnek ilan
    </span>
  );
}
