import Link from "next/link";
import { Suspense } from "react";
import { Briefcase, ClipboardList, FileHeart, Landmark, Search } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { countPendingWork, requireAdmin } from "@/lib/data/admin";

async function Summary() {
  await requireAdmin();
  const counts = await countPendingWork();
  const cards = [
    { href: "/yonetim/basvurular", label: "Bekleyen başvuru", value: counts.clinics, icon: ClipboardList },
    { href: "/yonetim/ilanlar", label: "Bekleyen ilan", value: counts.listings, icon: FileHeart },
    { href: "/yonetim/kayip-ilanlari", label: "Bekleyen kayıp ilanı", value: counts.lostPosts, icon: Search },
    { href: "/yonetim/is-ilanlari", label: "Bekleyen iş ilanı", value: counts.servicePosts, icon: Briefcase },
  ];
  return (
    <div className="flex flex-col gap-6">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              className="flex items-center gap-4 rounded-3xl bg-card p-6 shadow-soft transition motion-safe:hover:-translate-y-0.5"
            >
              <span className={`grid size-14 place-items-center rounded-full ${c.value ? "bg-peach-light" : "bg-mint"}`}>
                <c.icon className="size-7 text-forest" strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="font-display text-4xl font-bold text-forest">{c.value}</span>
                <span className="font-semibold text-ink">{c.label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/yonetim/kurumlar"
        className="inline-flex min-h-12 items-center gap-2 self-start rounded-full border-2 border-forest px-5 font-semibold text-forest transition hover:bg-mint active:scale-95"
      >
        <Landmark className="size-5" strokeWidth={2} aria-hidden="true" />
        Kurum rehberini düzenle
      </Link>
    </div>
  );
}

export default function AdminHomePage() {
  return (
    <>
      <AdminTabs active="ozet" />
      <Suspense fallback={<AdminSkeleton rows={1} />}>
        <Summary />
      </Suspense>
    </>
  );
}
