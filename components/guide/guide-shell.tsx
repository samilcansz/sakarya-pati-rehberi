"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type ReactNode } from "react";
import { FilterBar, useSearchInput } from "@/components/filters/filter-bar";
import { GUIDE_TYPE_FILTERS, type GuideTypeFilter } from "@/lib/constants";
import { guideHref, type GuideFilters } from "@/lib/guide";

/** Sekme etiketleri (kısa). */
const TAB_LABELS: Record<GuideTypeFilter, string> = {
  tumu: "Tümü",
  veteriner: "Veteriner klinikleri",
  barinak: "Barınak ve bakımevleri",
};

export type GuideCounts = Record<GuideTypeFilter, number>;

/**
 * Rehber filtreleri (ortak FilterBar) + sonuç alanı. Filtreler URL'de tutulur (router.replace);
 * sonuçlar sunucuda üretilip children olarak gelir.
 */
export function GuideShell({ filters, counts, children }: { filters: GuideFilters; counts: GuideCounts; children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(filters);

  function navigate(next: GuideFilters) {
    startTransition(() => {
      setOptimistic(next);
      router.replace(guideHref(next), { scroll: false });
    });
  }
  const search = useSearchInput(filters.q, (q) => navigate({ ...optimistic, q }));

  return (
    <div className="flex flex-col">
      <FilterBar
        district={optimistic.district}
        onDistrictChange={(district) => navigate({ ...optimistic, q: search.take(), district })}
        query={search.q}
        onQueryChange={search.change}
        onQuerySubmit={() => navigate({ ...optimistic, q: search.take() })}
        searchPlaceholder="Kurum adıyla ara"
        hasFilters={!!(optimistic.district || optimistic.type !== "tumu" || search.q)}
        onClear={() => navigate({ ...optimistic, district: null, type: "tumu", q: search.take("") })}
        tabs={GUIDE_TYPE_FILTERS.map((f) => ({ value: f.value, label: TAB_LABELS[f.value], count: counts[f.value] }))}
        selectedTab={optimistic.type}
        onTabChange={(type) => navigate({ ...optimistic, q: search.take(), type })}
        tabsLabel="Kurum türü"
      />
      <div
        aria-busy={isPending}
        className={`mx-auto w-full max-w-6xl px-4 pb-16 pt-6 transition-opacity ${isPending ? "opacity-60" : "opacity-100"}`}
      >
        {children}
      </div>
    </div>
  );
}
