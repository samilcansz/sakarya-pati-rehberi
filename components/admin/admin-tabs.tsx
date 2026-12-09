import Link from "next/link";
import { Suspense } from "react";
import { countPendingWork } from "@/lib/data/admin";

const TABS = [
  { key: "ozet", href: "/yonetim", label: "Özet" },
  { key: "basvurular", href: "/yonetim/basvurular", label: "Başvurular" },
  { key: "ilanlar", href: "/yonetim/ilanlar", label: "İlanlar" },
  { key: "kayip", href: "/yonetim/kayip-ilanlari", label: "Kayıp ilanları" },
  { key: "is", href: "/yonetim/is-ilanlari", label: "İş ilanları" },
  { key: "kurumlar", href: "/yonetim/kurumlar", label: "Kurumlar" },
] as const;
export type AdminTabKey = (typeof TABS)[number]["key"];

type Counts = { clinics: number; listings: number; lostPosts: number; servicePosts: number };
/** Sekme → bekleyen iş sayacı. */
const BADGE_OF: Partial<Record<AdminTabKey, keyof Counts>> = {
  basvurular: "clinics",
  ilanlar: "listings",
  kayip: "lostPosts",
  is: "servicePosts",
};

function Tabs({ active, counts }: { active: AdminTabKey; counts?: Counts }) {
  const badge = (key: AdminTabKey) => {
    const field = BADGE_OF[key];
    return field && counts ? counts[field] : 0;
  };
  return (
    <nav aria-label="Yönetim bölümleri" className="-mx-4 mb-6 overflow-x-auto px-4">
      <ul className="flex w-max gap-2">
        {TABS.map((t) => {
          const n = badge(t.key);
          const current = t.key === active;
          return (
            <li key={t.key}>
              <Link
                href={t.href}
                aria-current={current ? "page" : undefined}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 px-4 font-semibold transition active:scale-95 ${
                  current ? "border-forest bg-forest text-white" : "border-mint bg-card text-ink hover:bg-mint/60"
                }`}
              >
                {t.label}
                {!!n && (
                  <span className="inline-grid min-w-6 place-items-center rounded-full bg-peach px-1.5 text-sm font-bold text-ink">
                    {n}
                    <span className="sr-only"> bekleyen</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

async function TabsWithCounts({ active }: { active: AdminTabKey }) {
  const counts = await countPendingWork();
  return <Tabs active={active} counts={counts} />;
}

export function AdminTabs({ active }: { active: AdminTabKey }) {
  return (
    <Suspense fallback={<Tabs active={active} />}>
      <TabsWithCounts active={active} />
    </Suspense>
  );
}
