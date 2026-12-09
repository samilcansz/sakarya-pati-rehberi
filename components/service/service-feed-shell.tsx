"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type ReactNode } from "react";
import { FilterBar, useSearchInput } from "@/components/filters/filter-bar";
import { CompactSelect, Segmented } from "@/components/filters/compact-select";
import { SERVICE_TYPES, SPECIES, SPECIES_LABELS, type ServiceKind, type ServiceType, type Species } from "@/lib/constants";
import type { ServiceFeedCounts } from "@/lib/data/service-posts";
import { serviceFeedHref, type ServiceFeedFilters } from "@/lib/service";

type Filters = Omit<ServiceFeedFilters, "page">;

/** Segment seçicideki kısa adlar. */
const SEGMENT_LABELS: Record<ServiceType, string> = {
  gezdirme: "Gezdirme",
  evde_bakim: "Evde bakım",
  konaklama: "Konaklama",
  diger: "Diğer",
};

/**
 * İş ilanları filtreleri (ortak FilterBar: ilçe, başlık araması, Hizmet verenler/Bakıcı arayanlar sekmeleri +
 * hizmet türü segmentleri ve hayvan türü) + sonuç alanı. Filtreler URL'de; filtre değişince sayfalama başa döner.
 */
export function ServiceFeedShell({ filters, counts, children }: { filters: ServiceFeedFilters; counts: ServiceFeedCounts; children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(filters);

  function navigate(next: Filters) {
    const target = { ...next, page: 1 };
    startTransition(() => {
      setOptimistic(target);
      router.replace(serviceFeedHref(target), { scroll: false });
    });
  }
  const search = useSearchInput(filters.q, (q) => navigate({ ...optimistic, q }));

  const tabs: { value: ServiceKind; label: string; count: number }[] = [
    { value: "veren", label: "Hizmet verenler", count: counts.veren },
    { value: "arayan", label: "Bakıcı arayanlar", count: counts.arayan },
  ];
  const typeOptions: { value: ServiceType | null; label: string }[] = [
    { value: null, label: "Tümü" },
    ...SERVICE_TYPES.map((t) => ({ value: t, label: SEGMENT_LABELS[t] })),
  ];
  const speciesOptions: { value: Species | null; label: string }[] = [
    { value: null, label: "Tüm hayvanlar" },
    ...SPECIES.map((s) => ({ value: s, label: SPECIES_LABELS[s] })),
  ];

  return (
    <div className="flex flex-col">
      <FilterBar<ServiceKind>
        district={optimistic.district}
        onDistrictChange={(district) => navigate({ ...optimistic, q: search.take(), district })}
        query={search.q}
        onQueryChange={search.change}
        onQuerySubmit={() => navigate({ ...optimistic, q: search.take() })}
        searchPlaceholder="İlan başlığında ara"
        hasFilters={!!(optimistic.serviceType || optimistic.district || optimistic.species || search.q)}
        onClear={() => navigate({ kind: optimistic.kind, serviceType: null, district: null, species: null, q: search.take("") })}
        tabs={tabs}
        selectedTab={optimistic.kind}
        onTabChange={(kind) => navigate({ ...optimistic, q: search.take(), kind })}
        tabsLabel="İlan tipi"
        extra={
          <>
            <Segmented
              label="Hizmet türü"
              value={optimistic.serviceType}
              options={typeOptions}
              onChange={(serviceType) => navigate({ ...optimistic, q: search.take(), serviceType })}
            />
            <CompactSelect
              label="Hayvan türü"
              value={optimistic.species}
              options={speciesOptions}
              onChange={(species) => navigate({ ...optimistic, q: search.take(), species })}
            />
          </>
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
