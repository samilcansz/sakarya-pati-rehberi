import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { List, Map as MapIcon } from "lucide-react";
import { GuideEmpty } from "@/components/guide/guide-empty";
import { GuideMap, type MapInstitution } from "@/components/guide/guide-map";
import { GuideShell, type GuideCounts } from "@/components/guide/guide-shell";
import { GuideSkeleton } from "@/components/guide/guide-skeleton";
import { InstitutionCard } from "@/components/guide/institution-card";
import { PageHeader } from "@/components/layout/page-header";
import { DISTRICTS, districtName, GUIDE_TYPE_FILTERS, INSTITUTION_TYPE_LABELS, type DistrictSlug } from "@/lib/constants";
import { getInstitutions } from "@/lib/data/institutions";
import { formatMonthYear } from "@/lib/format";
import { DISTRICT_LOCATIVE, guideHref, parseGuideParams, typesForFilter, type GuideFilters } from "@/lib/guide";
import { directionsUrl } from "@/lib/maps";
import { formatPhone, telHref } from "@/lib/phone";
import type { Institution } from "@/lib/types";

export const metadata: Metadata = {
  title: "Veterinerler",
  description: "Sakarya'daki veteriner kliniklerini, barınakları ve bakımevlerini ilçe ilçe bul.",
};

/** "2026'da", "2025'te": yılın okunuşunun son sözcüğüne göre bulunma eki. */
function yearLocative(year: number): string {
  const ones = ["", "de", "de", "te", "te", "te", "da", "de", "de", "da"]; // bir, iki, üç, dört, beş, altı, yedi, sekiz, dokuz
  const tens = ["", "da", "de", "da", "ta", "de", "da", "de", "de", "da"]; // on, yirmi, otuz, kırk, elli, altmış, yetmiş, seksen, doksan
  const suffix = year % 10 ? ones[year % 10] : (year / 10) % 10 ? tens[Math.floor(year / 10) % 10] : "de"; // bin
  return `${year}'${suffix}`;
}

/** "Aralık 2026'da" */
function compiledAt(rows: Institution[]): string | null {
  const latest = rows.reduce<string | null>((m, i) => (!m || i.last_checked_at > m ? i.last_checked_at : m), null);
  if (!latest) return null;
  const [month] = formatMonthYear(latest).split(" ");
  return `${month} ${yearLocative(Number(latest.slice(0, 4)))}`;
}

function ViewToggle({ filters }: { filters: GuideFilters }) {
  const item = (view: GuideFilters["view"], label: string, Icon: typeof List) => {
    const active = filters.view === view;
    return (
      <Link
        href={guideHref({ ...filters, view })}
        scroll={false}
        replace
        aria-current={active ? "page" : undefined}
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
          active ? "bg-forest text-white" : "text-ink-muted hover:text-forest"
        }`}
      >
        <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
        {label}
      </Link>
    );
  };
  return (
    <nav aria-label="Görünüm" className="inline-flex shrink-0 rounded-full border border-forest/10 bg-white p-1">
      {item("liste", "Liste", List)}
      {item("harita", "Harita", MapIcon)}
    </nav>
  );
}

function CardGrid({ items }: { items: Institution[] }) {
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {items.map((i) => (
        <li key={i.id} className="flex">
          <InstitutionCard institution={i} />
        </li>
      ))}
    </ul>
  );
}

async function GuideResults({ searchParams }: { searchParams: PageProps<"/rehber">["searchParams"] }) {
  const filters = parseGuideParams(await searchParams);
  // Sekme sayıları için tür filtresi olmadan çekilir (ilçe ve arama uygulanır), tür burada süzülür.
  const all = await getInstitutions({ ...filters, type: "tumu" });
  const counts = Object.fromEntries(
    GUIDE_TYPE_FILTERS.map((f) => [f.value, all.filter((i) => (f.types as readonly string[]).includes(i.type)).length]),
  ) as GuideCounts;
  const types = typesForFilter(filters.type) as readonly string[];
  const institutions = all.filter((i) => types.includes(i.type));
  const when = compiledAt(all);

  const countText = filters.district
    ? `${DISTRICT_LOCATIVE[filters.district]} ${institutions.length} kurum`
    : `${institutions.length} kurum`;

  let body: React.ReactNode;
  if (institutions.length === 0) {
    body = <GuideEmpty filters={filters} />;
  } else if (filters.view === "harita") {
    const located = institutions.filter((i) => i.lat !== null && i.lng !== null);
    const items: MapInstitution[] = located.map((i) => ({
      id: i.id,
      name: i.name,
      isClinic: i.type === "veteriner_klinigi",
      typeLabel: INSTITUTION_TYPE_LABELS[i.type],
      districtLabel: districtName(i.district),
      lat: i.lat as number,
      lng: i.lng as number,
      phoneText: i.phone ? formatPhone(i.phone) : null,
      tel: i.phone ? telHref(i.phone) : null,
      directions: directionsUrl(i),
    }));
    const missing = institutions.length - located.length;
    body = (
      <div className="flex flex-col gap-3">
        <GuideMap items={items} />
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full bg-green ring-2 ring-white" aria-hidden="true" /> Veteriner kliniği
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full bg-peach ring-2 ring-white" aria-hidden="true" /> Barınak veya bakımevi
          </span>
          {missing > 0 && (
            <span>
              {missing} kurumun konumu yok; onları{" "}
              <Link href={guideHref({ ...filters, view: "liste" })} scroll={false} className="font-semibold text-forest underline underline-offset-4">
                listede
              </Link>{" "}
              görebilirsin.
            </span>
          )}
        </p>
      </div>
    );
  } else if (!filters.district) {
    // Tüm ilçeler: ilçe adına göre gruplanır (sabit ilçe sırası).
    const groups = DISTRICTS.map((d) => ({ slug: d.slug as DistrictSlug, name: d.name, items: institutions.filter((i) => i.district === d.slug) })).filter(
      (g) => g.items.length > 0,
    );
    body = (
      <div className="flex flex-col gap-10">
        {groups.map((g) => (
          <section key={g.slug} aria-labelledby={`ilce-${g.slug}`}>
            <h2 id={`ilce-${g.slug}`} className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-ink-muted">
              {g.name} <span className="font-normal">· {g.items.length}</span>
            </h2>
            <CardGrid items={g.items} />
          </section>
        ))}
      </div>
    );
  } else {
    body = <CardGrid items={institutions} />;
  }

  return (
    <GuideShell filters={filters} counts={counts}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p role="status" className="font-display text-xl font-semibold text-forest">
          {countText}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-sm text-ink-muted">
            {when ? `Bilgiler ${when} derlendi · ` : ""}Gitmeden önce arayarak teyit edin
          </p>
          <ViewToggle filters={filters} />
        </div>
      </div>
      {body}
    </GuideShell>
  );
}

export default function GuidePage({ searchParams }: PageProps<"/rehber">) {
  return (
    <main className="flex-1">
      <PageHeader title="Yakınındaki veterineri bul">
        <p>İlçeni seç; veteriner kliniklerini, barınakları ve bakımevlerini gör, tek dokunuşla ara ya da yol tarifi al.</p>
      </PageHeader>
      <Suspense fallback={<GuideSkeleton />}>
        <GuideResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
