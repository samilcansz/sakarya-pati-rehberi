import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronDown, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { LostCard } from "@/components/lost/lost-card";
import { LostFeedShell } from "@/components/lost/lost-feed-shell";
import { LostSteps } from "@/components/lost/lost-steps";
import { ScamWarning } from "@/components/lost/scam-warning";
import { FeedSkeleton } from "@/components/posts/feed-skeleton";
import { PostEmpty } from "@/components/posts/post-empty";
import { Button } from "@/components/ui/button";
import { LISTINGS_PAGE_SIZE } from "@/lib/constants";
import { countPublishedLostPosts, getLostFeed } from "@/lib/data/lost-pets";
import { lostFeedHref, parseLostFeedParams } from "@/lib/lost";

export const metadata: Metadata = {
  title: "Kayıp İlanları",
  description: "Sakarya'da kaybolan ve bulunan kedi, köpek ve diğer hayvanların ilanları. İlan sahibine telefonla ulaş.",
};

const SECONDARY =
  "inline-flex min-h-11 items-center rounded-full border border-forest/20 px-5 font-semibold text-forest transition hover:bg-mint-soft active:scale-95";

async function LostResults({ searchParams }: { searchParams: PageProps<"/kayip-ilanlari">["searchParams"] }) {
  const filters = parseLostFeedParams(await searchParams);
  // "Daha fazla göster": sayfa=N ilk N×12 ilanı gösterir (yenileyince de korunur).
  const { posts, total, counts } = await getLostFeed({
    kind: filters.kind,
    district: filters.district,
    species: filters.species,
    q: filters.q,
    limit: filters.page * LISTINGS_PAGE_SIZE,
  });
  const hasFilters = !!(filters.kind || filters.district || filters.species || filters.q);

  let empty: React.ReactNode = null;
  if (posts.length === 0) {
    const anyPublished = hasFilters ? (await countPublishedLostPosts()) > 0 : false;
    empty = anyPublished ? (
      <PostEmpty icon={Search} message="Seçtiğiniz filtrelere uygun ilan bulunamadı.">
        <Link href="/kayip-ilanlari" scroll={false} className={SECONDARY}>
          Filtreleri temizle
        </Link>
      </PostEmpty>
    ) : (
      <PostEmpty icon={Search} message="Şu anda yayımlanmış kayıp veya bulundu ilanı bulunmuyor." />
    );
  }

  return (
    <LostFeedShell filters={filters} counts={counts}>
      <ScamWarning className="mb-8" />
      {empty ?? (
        <>
          <p role="status" className="sr-only">
            {total} ilan
          </p>
          <ul className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => (
              <li key={p.id}>
                <LostCard post={p} priority={i < 3} />
              </li>
            ))}
          </ul>
          {posts.length < total && (
            <div className="mt-10 flex justify-center">
              <Button
                href={lostFeedHref({ ...filters, page: filters.page + 1 })}
                scroll={false}
                replace
                iconRight={<ChevronDown strokeWidth={2} aria-hidden="true" />}
              >
                Daha fazla göster
              </Button>
            </div>
          )}
        </>
      )}
      <LostSteps />
    </LostFeedShell>
  );
}

export default function LostPetsPage({ searchParams }: PageProps<"/kayip-ilanlari">) {
  return (
    <main className="flex-1">
      <PageHeader
        title="Kayıp ve bulunan dostlar"
        actions={
          // Giriş yoksa proxy /giris/bireysel?next=… ile girişe, giriş sonrası forma döndürür; klinik hesabı kendi formuna gider.
          <Button href="/hesabim/ilan/yeni" iconLeft={<Plus strokeWidth={2.5} aria-hidden="true" />} className="sm:mt-2">
            İlan ver
          </Button>
        }
      >
        <p>
          Hayvanını mı kaybettin, yoksa sahibini arayan bir hayvan mı buldun? İlanlar yönetici onayından sonra yayına
          girer; bakmak için hesap gerekmez.
        </p>
      </PageHeader>
      <Suspense fallback={<FeedSkeleton />}>
        <LostResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
