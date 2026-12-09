import type { Metadata } from "next";
import { Suspense } from "react";
import { Heart } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { LostKindLabel, lostMeta } from "@/components/lost/lost-card";
import { LostUnavailable } from "@/components/lost/lost-unavailable";
import { ScamWarning } from "@/components/lost/scam-warning";
import { callableNumber, ContactPanel, DETAIL_RULE, DetailFact, MobileCallBar, PostDetailSkeleton } from "@/components/posts/detail-parts";
import { PostGallery } from "@/components/posts/post-gallery";
import { districtName, SITE_NAME, SPECIES_LABELS } from "@/lib/constants";
import { getVisibleLostPost } from "@/lib/data/lost-pets";
import { formatDate, formatLongDate } from "@/lib/format";
import { lostDateLabel, lostPetName, lostPostTitle } from "@/lib/lost";
import { siteUrl } from "@/lib/site";
import { isLocalAsset, lostPhotoUrl } from "@/lib/storage";

type Props = PageProps<"/kayip-ilanlari/[id]">;

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const post = await getVisibleLostPost(id);
  if (!post) return { title: "İlan yayında değil", robots: { index: false, follow: true } };
  const title = `${lostPostTitle(post)} — ${districtName(post.district)}`;
  const description = post.description.replace(/\s+/g, " ").slice(0, 160);
  const hasCover = post.photos.length > 0;
  return {
    title,
    description,
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title,
      description,
      locale: "tr_TR",
      // JPEG paylaşım görseli (app/og/kayip/[id]/route.ts); WhatsApp WebP/SVG önizlemesi göstermez.
      images: hasCover
        ? [{ url: `/og/kayip/${post.id}`, width: 1200, height: 630, type: "image/jpeg", alt: `${title} fotoğrafı` }]
        : undefined,
    },
    twitter: { card: hasCover ? "summary_large_image" : "summary" },
  };
}

async function LostDetailContent({ params }: { params: Props["params"] }) {
  const { id } = await params;
  const post = await getVisibleLostPost(id);
  // Normalde proxy.ts 404 ile "yayında değil" sayfasına yönlendirir; bu, arada yayından kalkma durumu içindir.
  if (!post) return <LostUnavailable />;

  const title = lostPostTitle(post);
  const resolved = post.status === "resolved";
  const contact = { closed: resolved, isSample: post.is_sample, phone: post.contact_phone, clinic: post.clinic };
  const number = callableNumber(contact);
  const url = `${siteUrl()}/kayip-ilanlari/${post.id}`;
  const photos = post.photos.map((p, i) => ({
    id: p.id,
    src: lostPhotoUrl(p.storage_path),
    alt: `${title} fotoğrafı ${i + 1}`,
    unoptimized: isLocalAsset(p.storage_path),
  }));
  const place = post.neighborhood ? `${districtName(post.district)}, ${post.neighborhood}` : districtName(post.district);

  return (
    <>
      <PageHeader back={{ href: "/kayip-ilanlari", label: "Tüm kayıp ilanları" }} width="6xl" />
      {/* Mobilde alttaki sabit "Ara" çubuğu içeriği örtmesin. */}
      <main className={`mx-auto w-full max-w-6xl flex-1 px-4 sm:pb-16 ${number ? "pb-32" : "pb-12"}`}>
        <div className="grid gap-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12">
          <PostGallery
            photos={photos}
            title={title}
            sample={post.is_sample}
            dimmed={post.stale}
            band={
              resolved && (
                <>
                  <Heart className="size-6 shrink-0 fill-peach text-peach motion-safe:animate-[heart-pop_0.8s_ease-out]" {...ICON} />
                  {post.kind === "kayip" ? "Kavuştu 🎉" : "Sahibine kavuştu 🎉"}
                </>
              )
            }
          />

          <div className="flex flex-col gap-6 md:sticky md:top-28 md:self-start">
            <header className="flex flex-col gap-3">
              <span className="self-start">
                <LostKindLabel kind={post.kind} size="lg" />
              </span>
              <h1 className="text-4xl leading-tight tracking-tight sm:text-5xl">{lostPetName(post)}</h1>
              <p className="text-lg text-ink">{lostMeta(post)}</p>
              <p className="text-sm text-ink-muted">
                {post.published_at && <>Yayın tarihi: {formatDate(post.published_at)}</>}
                {post.stale && <> · Bu ilan eski olabilir</>}
              </p>
            </header>

            <dl className={`grid grid-cols-2 gap-x-6 gap-y-4 pt-6 ${DETAIL_RULE}`}>
              <DetailFact label="Tür" value={SPECIES_LABELS[post.species]} />
              <DetailFact label="İlçe / semt" value={place} />
              <DetailFact label={lostDateLabel(post.kind)} value={formatLongDate(post.event_date)} />
              <DetailFact label="Adı" value={post.pet_name?.trim() || "Bilinmiyor"} />
              <DetailFact label="Belirgin özellikler" value={post.distinguishing_marks} wide />
            </dl>

            <section aria-labelledby="aciklama" className={`flex flex-col gap-2 pt-6 ${DETAIL_RULE}`}>
              <h2 id="aciklama" className="text-xl tracking-tight">
                Açıklama
              </h2>
              <p className="whitespace-pre-line leading-relaxed text-ink">{post.description}</p>
            </section>

            <ContactPanel
              {...contact}
              heading={
                post.kind === "kayip" ? "Gördüysen ilan sahibine haber ver" : post.clinic ? "Senin mi? Kliniğe ulaş" : "Senin mi? Bulan kişiye ulaş"
              }
              closedText="Bu ilan kapatıldı; telefon numarası artık gösterilmiyor."
              shareTitle={`${title} (${districtName(post.district)})`}
              url={url}
              footnote={
                post.clinic
                  ? "Bu ilanı onaylı bir veteriner kliniği verdi. Hayvanı almadan önce sahibi olduğunu gösterebilmen istenebilir."
                  : "Bilgiler ilan sahibine aittir. Görüşmeyi güvenli, kalabalık bir yerde yap."
              }
            />
            <ScamWarning />
          </div>
        </div>
      </main>
      {number && <MobileCallBar number={number} />}
    </>
  );
}

export default function LostPostPage({ params }: Props) {
  return (
    <Suspense fallback={<PostDetailSkeleton />}>
      <LostDetailContent params={params} />
    </Suspense>
  );
}
