import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronDown } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { AdoptedStrip } from "@/components/listings/adopted-strip";
import { PostEmpty } from "@/components/posts/post-empty";
import { FeedSkeleton } from "@/components/posts/feed-skeleton";
import { AdoptionSteps } from "@/components/listings/adoption-steps";
import { FeedShell } from "@/components/listings/feed-shell";
import { ListingCard } from "@/components/listings/listing-card";
import { LISTINGS_PAGE_SIZE } from "@/lib/constants";
import { countPublishedListings, getAdoptedListings, getAdoptionFeed } from "@/lib/data/listings";
import { feedHref, parseFeedParams } from "@/lib/feed";

export const metadata: Metadata = {
  title: "Sahiplendirme",
  description: "Sakarya'daki onaylı veteriner kliniklerinin yuva arayan kedi ve köpek ilanları.",
};

const SECONDARY =
  "inline-flex min-h-11 items-center rounded-full border border-forest/20 px-5 font-semibold text-forest transition hover:bg-mint-soft active:scale-95";

async function FeedResults({ searchParams }: { searchParams: PageProps<"/sahiplendirme">["searchParams"] }) {
  const filters = parseFeedParams(await searchParams);
  // "Daha fazla göster": sayfa=N ilk N×12 ilanı gösterir (yenileyince de korunur).
  const [{ listings, total, counts }, adopted] = await Promise.all([
    getAdoptionFeed({ district: filters.district, species: filters.species, q: filters.q, limit: filters.page * LISTINGS_PAGE_SIZE }),
    getAdoptedListings(8),
  ]);
  const hasFilters = !!(filters.district || filters.species || filters.q);

  let empty: React.ReactNode = null;
  if (listings.length === 0) {
    const anyPublished = hasFilters ? (await countPublishedListings()) > 0 : false;
    empty = anyPublished ? (
      <PostEmpty message="Seçtiğiniz filtrelere uygun ilan bulunamadı.">
        <Link href="/sahiplendirme" scroll={false} className={SECONDARY}>
          Filtreleri temizle
        </Link>
      </PostEmpty>
    ) : (
      <PostEmpty message="Şu anda yayımlanmış ilan bulunmuyor." />
    );
  }

  return (
    <FeedShell filters={filters} counts={counts}>
      <AdoptionSteps />
      {empty ?? (
        <>
          <p role="status" className="sr-only">
            {total} ilan
          </p>
          <ul className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {listings.map((l, i) => (
              <li key={l.id}>
                <ListingCard listing={l} priority={i < 3} />
              </li>
            ))}
          </ul>
          {listings.length < total && (
            <div className="mt-10 flex justify-center">
              <Button href={feedHref({ ...filters, page: filters.page + 1 })} scroll={false} replace iconRight={<ChevronDown strokeWidth={2} aria-hidden="true" />}>
                Daha fazla göster
              </Button>
            </div>
          )}
        </>
      )}
      <AdoptedStrip listings={adopted} />
    </FeedShell>
  );
}

export default function AdoptionPage({ searchParams }: PageProps<"/sahiplendirme">) {
  return (
    <main className="flex-1">
      <PageHeader title="Yuva arayan dostlarımız">
        <p>Bir patiye yuva ol. İlanları onaylı veteriner klinikleri verir; sahiplendirme görüşmesi klinikle yapılır.</p>
      </PageHeader>
      <Suspense fallback={<FeedSkeleton />}>
        <FeedResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
