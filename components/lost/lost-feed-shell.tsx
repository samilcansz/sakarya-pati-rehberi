"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type ReactNode } from "react";
import { FilterBar, useSearchInput } from "@/components/filters/filter-bar";
import { CompactSelect } from "@/components/filters/compact-select";
import { LOST_KINDS, LOST_KIND_LABELS, SPECIES, SPECIES_LABELS, type LostKind, type Species } from "@/lib/constants";
import type { LostFeedCounts } from "@/lib/data/lost-pets";
import { lostFeedHref, type LostFeedFilters } from "@/lib/lost";

type Tab = "tumu" | LostKind;
type Filters = Omit<LostFeedFilters, "page">;

/**
 * Kayıp ilanları filtreleri (ortak FilterBar: ilçe, isim/özellik araması, Tümü/Kayıp/Bulundu sekmeleri +
 * hayvan türü açılır listesi) + sonuç alanı. Filtreler URL'de; filtre değişince sayfalama başa döner.
 */
export function LostFeedShell({ filters, counts, children }: { filters: LostFeedFilters; counts: LostFeedCounts; children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(filters);

  function navigate(next: Filters) {
    const target = { ...next, page: 1 };
    startTransition(() => {
      setOptimistic(target);
      router.replace(lostFeedHref(target), { scroll: false });
    });
  }
  const search = useSearchInput(filters.q, (q) => navigate({ ...optimistic, q }));

  const tabs = [
    { value: "tumu" as Tab, label: "Tümü", count: counts.tumu },
    ...LOST_KINDS.map((k) => ({ value: k as Tab, label: LOST_KIND_LABELS[k], count: counts[k] })),
  ];
  const speciesOptions: { value: Species | null; label: string }[] = [
    { value: null, label: "Tüm hayvanlar" },
    ...SPECIES.map((s) => ({ value: s, label: SPECIES_LABELS[s] })),
  ];

  return (
    <div className="flex flex-col">
      <FilterBar<Tab>
        district={optimistic.district}
        onDistrictChange={(district) => navigate({ ...optimistic, q: search.take(), district })}
        query={search.q}
        onQueryChange={search.change}
        onQuerySubmit={() => navigate({ ...optimistic, q: search.take() })}
        searchPlaceholder="İsim veya özellik ara"
        hasFilters={!!(optimistic.kind || optimistic.district || optimistic.species || search.q)}
        onClear={() => navigate({ kind: null, district: null, species: null, q: search.take("") })}
        tabs={tabs}
        selectedTab={optimistic.kind ?? "tumu"}
        onTabChange={(t) => navigate({ ...optimistic, q: search.take(), kind: t === "tumu" ? null : t })}
        tabsLabel="İlan türü"
        extra={
          <CompactSelect
            label="Hayvan türü"
            value={optimistic.species}
            options={speciesOptions}
            onChange={(species) => navigate({ ...optimistic, q: search.take(), species })}
          />
        }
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
