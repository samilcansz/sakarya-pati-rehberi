import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Briefcase, ChevronDown, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { FeedSkeleton } from "@/components/posts/feed-skeleton";
import { PostEmpty } from "@/components/posts/post-empty";
import { SafetyStrip } from "@/components/service/safety-note";
import { ServiceCard } from "@/components/service/service-card";
import { ServiceFeedShell } from "@/components/service/service-feed-shell";
import { Button } from "@/components/ui/button";
import { LISTINGS_PAGE_SIZE } from "@/lib/constants";
import { countPublishedServicePosts, getServiceFeed } from "@/lib/data/service-posts";
import { parseServiceFeedParams, serviceFeedHref } from "@/lib/service";

export const metadata: Metadata = {
  title: "İş İlanları",
  description:
    "Sakarya'da köpek gezdirme, evde bakım ve konaklama: bakıcı arayan hayvan sahipleri ile hizmet verenlerin ilanları.",
};

const SECONDARY =
  "inline-flex min-h-11 items-center rounded-full border border-forest/20 px-5 font-semibold text-forest transition hover:bg-mint-soft active:scale-95";

async function ServiceResults({ searchParams }: { searchParams: PageProps<"/is-ilanlari">["searchParams"] }) {
  const filters = parseServiceFeedParams(await searchParams);
  // "Daha fazla göster": sayfa=N ilk N×12 ilanı gösterir (yenileyince de korunur).
  const { posts, total, counts } = await getServiceFeed({
    kind: filters.kind,
    serviceType: filters.serviceType,
    district: filters.district,
    species: filters.species,
    q: filters.q,
    limit: filters.page * LISTINGS_PAGE_SIZE,
  });
  const hasFilters = !!(filters.serviceType || filters.district || filters.species || filters.q);

  let empty: React.ReactNode = null;
  if (posts.length === 0) {
    const anyPublished = hasFilters ? (await countPublishedServicePosts(filters.kind)) > 0 : false;
    empty = anyPublished ? (
      <PostEmpty icon={Briefcase} message="Seçtiğiniz filtrelere uygun ilan bulunamadı.">
        <Link href={serviceFeedHref({ kind: filters.kind })} scroll={false} className={SECONDARY}>
          Filtreleri temizle
        </Link>
      </PostEmpty>
    ) : (
      <PostEmpty icon={Briefcase} message="Şu anda yayımlanmış iş ilanı bulunmuyor." />
    );
  }

  return (
    <ServiceFeedShell filters={filters} counts={counts}>
      <SafetyStrip className="mb-8" />
      {empty ?? (
        <>
          <p role="status" className="sr-only">
            {total} ilan
          </p>
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {posts.map((p, i) => (
              <li key={p.id}>
                <ServiceCard post={p} priority={i < 4} />
              </li>
            ))}
          </ul>
          {posts.length < total && (
            <div className="mt-10 flex justify-center">
              <Button
                href={serviceFeedHref({ ...filters, page: filters.page + 1 })}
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
    </ServiceFeedShell>
  );
}

export default function ServicePostsPage({ searchParams }: PageProps<"/is-ilanlari">) {
  return (
    <main className="flex-1">
      <PageHeader
        title="Bakıcı ve gezdirici ilanları"
        actions={
          // Giriş yoksa proxy /giris/bireysel?next=… ile girişe, giriş sonrası forma döndürür; klinik hesabı kendi formuna gider.
          <Button href="/hesabim/is-ilani/yeni" iconLeft={<Plus strokeWidth={2.5} aria-hidden="true" />} className="sm:mt-2">
            İlan ver
          </Button>
        }
      >
        <p>
          Tatile mi çıkıyorsun, yoksa hayvan gezdirme ya da bakım hizmeti mi veriyorsun? İlanlar yönetici onayından sonra
          yayına girer; bakmak için hesap gerekmez.
        </p>
      </PageHeader>
      <Suspense fallback={<FeedSkeleton variant="rows" />}>
        <ServiceResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
