import type { Metadata } from "next";
import { Suspense } from "react";
import { CircleCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { callableNumber, ContactPanel, DETAIL_RULE, DetailFact, MobileCallBar, PostDetailSkeleton } from "@/components/posts/detail-parts";
import { PostGallery } from "@/components/posts/post-gallery";
import { SERVICE_KIND_TEXT } from "@/components/service/service-card";
import { SafetyList } from "@/components/service/safety-note";
import { ServiceUnavailable } from "@/components/service/service-unavailable";
import { ServiceVisual } from "@/components/service/service-visual";
import {
  districtName,
  SERVICE_KIND_LABELS,
  SERVICE_SPECIES_LABELS,
  SERVICE_TYPE_LABELS,
  SITE_NAME,
} from "@/lib/constants";
import { getVisibleServicePost } from "@/lib/data/service-posts";
import { formatDate } from "@/lib/format";
import { scheduleText } from "@/lib/service";
import { siteUrl } from "@/lib/site";
import { isLocalAsset, servicePhotoUrl } from "@/lib/storage";

type Props = PageProps<"/is-ilanlari/[id]">;

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const post = await getVisibleServicePost(id);
  if (!post) return { title: "İlan yayında değil", robots: { index: false, follow: true } };
  const title = `${post.title} — ${districtName(post.district)}`;
  const description = post.description.replace(/\s+/g, " ").slice(0, 160);
  const hasCover = post.photos.length > 0 && !isLocalAsset(post.photos[0].storage_path);
  return {
    title,
    description,
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title,
      description,
      locale: "tr_TR",
      // JPEG paylaşım görseli (app/og/is/[id]/route.ts); fotoğrafsız ilanda sitenin genel görseli kullanılır.
      images: hasCover
        ? [{ url: `/og/is/${post.id}`, width: 1200, height: 630, type: "image/jpeg", alt: `${title} fotoğrafı` }]
        : undefined,
    },
    twitter: { card: hasCover ? "summary_large_image" : "summary" },
  };
}

async function ServiceDetailContent({ params }: { params: Props["params"] }) {
  const { id } = await params;
  const post = await getVisibleServicePost(id);
  // Normalde proxy.ts 404 ile "yayında değil" sayfasına yönlendirir; bu, arada yayından kalkma durumu içindir.
  if (!post) return <ServiceUnavailable />;

  const closed = post.status === "closed";
  const contact = { closed, isSample: post.is_sample, phone: post.contact_phone, clinic: post.clinic };
  const number = callableNumber(contact);
  const url = `${siteUrl()}/is-ilanlari/${post.id}`;
  const kind = SERVICE_KIND_TEXT[post.kind];
  const photos = post.photos.map((p, i) => ({
    id: p.id,
    src: servicePhotoUrl(p.storage_path),
    alt: `${post.title} fotoğrafı ${i + 1}`,
    unoptimized: isLocalAsset(p.storage_path),
  }));

  return (
    <>
      <PageHeader back={{ href: post.kind === "arayan" ? "/is-ilanlari?ilan=arayan" : "/is-ilanlari", label: "Tüm iş ilanları" }} width="6xl" />
      {/* Mobilde alttaki sabit "Ara" çubuğu içeriği örtmesin. */}
      <main className={`mx-auto w-full max-w-6xl flex-1 px-4 sm:pb-16 ${number ? "pb-32" : "pb-12"}`}>
        <div className="grid gap-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12">
          <PostGallery
            photos={photos}
            title={post.title}
            sample={post.is_sample}
            dimmed={post.stale}
            placeholder={<ServiceVisual type={post.service_type} iconClassName="size-20" />}
            band={
              closed && (
                <>
                  <CircleCheck className="size-6 shrink-0" {...ICON} />
                  Bu ilan kapandı
                </>
              )
            }
          />

          <div className="flex flex-col gap-6 md:sticky md:top-28 md:self-start">
            <header className="flex flex-col gap-2">
              <p className="text-sm text-ink-muted">
                {SERVICE_TYPE_LABELS[post.service_type]} · {districtName(post.district)}
              </p>
              <h1 className="text-3xl leading-tight tracking-tight sm:text-4xl">{post.title}</h1>
              <p className="text-lg text-ink">{[scheduleText(post), post.price_text?.trim()].filter(Boolean).join(" · ")}</p>
              <p className="text-sm text-ink-muted">
                <span className={`font-semibold ${kind.className}`}>{kind.label}</span>
                {post.published_at && <> · Yayın tarihi: {formatDate(post.published_at)}</>}
                {post.stale && <> · Bu ilan eski olabilir</>}
              </p>
            </header>

            <dl className={`grid grid-cols-2 gap-x-6 gap-y-4 pt-6 ${DETAIL_RULE}`}>
              <DetailFact label="İlan tipi" value={SERVICE_KIND_LABELS[post.kind]} />
              <DetailFact label="Hizmet türü" value={SERVICE_TYPE_LABELS[post.service_type]} />
              <DetailFact label="Hayvan türü" value={SERVICE_SPECIES_LABELS[post.species]} />
              <DetailFact label="İlçe" value={districtName(post.district)} />
              <DetailFact label="Tarih / süre" value={scheduleText(post)} />
              <DetailFact label="Ücret" value={post.price_text?.trim() || "Belirtilmedi"} />
            </dl>

            <section aria-labelledby="aciklama" className={`flex flex-col gap-2 pt-6 ${DETAIL_RULE}`}>
              <h2 id="aciklama" className="text-xl tracking-tight">
                Açıklama
              </h2>
              <p className="whitespace-pre-line leading-relaxed text-ink">{post.description}</p>
            </section>

            <ContactPanel
              {...contact}
              heading={post.kind === "arayan" ? "Bakıcı olabilirim, ilan sahibine ulaş" : "Hizmet verenle iletişime geç"}
              closedText="Bu ilan kapandı; telefon numarası artık gösterilmiyor."
              shareTitle={`${post.title} (${districtName(post.district)})`}
              url={url}
              footnote={
                post.clinic
                  ? "Bu ilanı onaylı bir veteriner kliniği verdi. Ücret ve koşullar klinikle konuşulur."
                  : "Bilgiler ilan sahibine aittir. Ücret ve koşullar taraflar arasında konuşulur."
              }
            />
            <SafetyList className={`pt-6 ${DETAIL_RULE}`} />
          </div>
        </div>
      </main>
      {number && <MobileCallBar number={number} />}
    </>
  );
}

export default function ServicePostPage({ params }: Props) {
  return (
    <Suspense fallback={<PostDetailSkeleton />}>
      <ServiceDetailContent params={params} />
    </Suspense>
  );
}
