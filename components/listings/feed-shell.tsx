"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type ReactNode } from "react";
import { FilterBar, useSearchInput } from "@/components/filters/filter-bar";
import { SPECIES, SPECIES_LABELS, type Species } from "@/lib/constants";
import { feedHref, type FeedFilters } from "@/lib/feed";

export type FeedCounts = Record<"tumu" | Species, number>;
type Tab = "tumu" | Species;

/**
 * Sahiplendirme filtreleri (ortak FilterBar: ilçe, isimle arama, tür sekmeleri) + sonuç alanı.
 * Filtreler URL'de tutulur; filtre değişince sayfalama başa döner.
 */
export function FeedShell({ filters, counts, children }: { filters: FeedFilters; counts: FeedCounts; children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(filters);

  function navigate(next: Omit<FeedFilters, "page">) {
    const target = { ...next, page: 1 };
    startTransition(() => {
      setOptimistic(target);
      router.replace(feedHref(target), { scroll: false });
    });
  }
  const search = useSearchInput(filters.q, (q) => navigate({ ...optimistic, q }));

  const tabs = [
    { value: "tumu" as Tab, label: "Tümü", count: counts.tumu },
    ...SPECIES.map((s) => ({ value: s as Tab, label: SPECIES_LABELS[s], count: counts[s] })),
  ];

  return (
    <div className="flex flex-col">
      <FilterBar<Tab>
        district={optimistic.district}
        onDistrictChange={(district) => navigate({ ...optimistic, q: search.take(), district })}
        query={search.q}
        onQueryChange={search.change}
        onQuerySubmit={() => navigate({ ...optimistic, q: search.take() })}
        searchPlaceholder="İsimle ara"
        hasFilters={!!(optimistic.district || optimistic.species || search.q)}
        onClear={() => navigate({ district: null, species: null, q: search.take("") })}
        tabs={tabs}
        selectedTab={optimistic.species ?? "tumu"}
        onTabChange={(t) => navigate({ ...optimistic, q: search.take(), species: t === "tumu" ? null : t })}
        tabsLabel="Hayvan türü"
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
