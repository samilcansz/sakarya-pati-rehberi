import type { Metadata } from "next";
import { Suspense } from "react";
import { Heart, MapPin, Phone, Stethoscope } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { PostGallery } from "@/components/posts/post-gallery";
import { ListingCard } from "@/components/listings/listing-card";
import { ListingUnavailable } from "@/components/listings/listing-unavailable";
import { ShareActions } from "@/components/listings/share-actions";
import { ANIMAL_SEX_LABELS, districtName, SITE_NAME, SPECIES_LABELS, TRI_STATE_LABELS } from "@/lib/constants";
import { getRelatedListings, getVisibleListing } from "@/lib/data/listings";
import { formatDate } from "@/lib/format";
import { listingMeta } from "@/lib/listing-meta";
import { whatsappShareHref } from "@/lib/lost";
import { formatPhone, telHref } from "@/lib/phone";
import { siteUrl } from "@/lib/site";
import { photoUrl } from "@/lib/storage";

type Props = PageProps<"/ilan/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await getVisibleListing(id);
  if (!listing) {
    return { title: "İlan yayında değil", robots: { index: false, follow: true } };
  }
  const description = listing.description.replace(/\s+/g, " ").slice(0, 160);
  const cover = listing.photos[0];
  return {
    title: listing.title,
    description,
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title: listing.title,
      description,
      locale: "tr_TR",
      // JPEG paylaşım görseli (app/og/ilan/[id]/route.ts); WhatsApp WebP önizlemesi göstermez.
      images: cover
        ? [{ url: `/og/ilan/${listing.id}`, width: 1200, height: 630, type: "image/jpeg", alt: `${listing.title} fotoğrafı` }]
        : undefined,
    },
    twitter: { card: cover ? "summary_large_image" : "summary" },
  };
}

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;
const RULE = "border-t border-forest/10";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}

async function Related({ id, species }: { id: string; species: Parameters<typeof getRelatedListings>[1] }) {
  const related = await getRelatedListings(id, species, 3);
  if (related.length === 0) return null;
  return (
    <section aria-labelledby="diger-ilanlar" className="mt-16 border-t border-forest/10 pt-12">
      <h2 id="diger-ilanlar" className="mb-6 text-2xl tracking-tight sm:text-3xl">
        Diğer yuva arayanlar
      </h2>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {related.map((l) => (
          <li key={l.id}>
            <ListingCard listing={l} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function ListingDetailContent({ params }: { params: Props["params"] }) {
  const { id } = await params;
  const listing = await getVisibleListing(id);
  // Normalde proxy.ts 404 ile "yayında değil" sayfasına yönlendirir; bu, arada yayından kalkma durumu içindir.
  if (!listing) return <ListingUnavailable />;

  const isAdopted = listing.status === "adopted";
  const clinic = listing.institution;
  const phone = !isAdopted && clinic?.phone ? clinic.phone : null;
  const url = `${siteUrl()}/ilan/${listing.id}`;
  const photos = listing.photos.map((p) => ({
    id: p.id,
    src: photoUrl(p.storage_path),
    alt: p.alt_text || `${listing.title} fotoğrafı`,
  }));

  return (
    <>
      <PageHeader back={{ href: "/sahiplendirme", label: "Tüm ilanlar" }} width="6xl" />
      {/* Mobilde alttaki sabit iletişim çubuğu içeriği örtmesin. */}
      <main className={`mx-auto w-full max-w-6xl flex-1 px-4 sm:pb-16 ${phone ? "pb-32" : "pb-12"}`}>
        <div className="grid gap-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12">
          <PostGallery
            photos={photos}
            title={listing.title}
            sample={listing.is_sample}
            band={
              isAdopted && (
                <>
                  <Heart className="size-6 shrink-0 fill-peach text-peach motion-safe:animate-[heart-pop_0.8s_ease-out]" {...ICON} />
                  Bu dost yuvasını buldu
                </>
              )
            }
          />

          <div className="flex flex-col gap-6 md:sticky md:top-28 md:self-start">
            <header className="flex flex-col gap-2">
              <h1 className="text-4xl leading-tight tracking-tight sm:text-5xl">{listing.title}</h1>
              <p className="text-lg text-ink">{listingMeta(listing)}</p>
              {listing.published_at && <p className="text-sm text-ink-muted">Yayın tarihi: {formatDate(listing.published_at)}</p>}
            </header>

            <dl className={`grid grid-cols-2 gap-x-6 gap-y-4 pt-6 ${RULE}`}>
              <Fact label="Tür" value={SPECIES_LABELS[listing.species]} />
              <Fact label="Cinsiyet" value={ANIMAL_SEX_LABELS[listing.sex]} />
              <Fact label="Yaş" value={listing.age_text?.trim() || "Bilinmiyor"} />
              <Fact label="İlçe" value={districtName(listing.district)} />
              <Fact label="Aşı" value={TRI_STATE_LABELS[listing.vaccinated]} />
              <Fact label="Kısırlaştırma" value={TRI_STATE_LABELS[listing.neutered]} />
            </dl>

            <section aria-labelledby="hikaye" className={`flex flex-col gap-2 pt-6 ${RULE}`}>
              <h2 id="hikaye" className="text-xl tracking-tight">
                Hikâyesi
              </h2>
              <p className="whitespace-pre-line leading-relaxed text-ink">{listing.description}</p>
              {listing.health_notes?.trim() && (
                <>
                  <h3 className="mt-3 text-lg tracking-tight">Sağlık notu</h3>
                  <p className="whitespace-pre-line leading-relaxed text-ink">{listing.health_notes}</p>
                </>
              )}
            </section>

            <aside aria-labelledby="klinik-baslik" className={`flex flex-col gap-4 pt-6 ${RULE}`}>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-soft text-forest">
                  <Stethoscope className="size-5" {...ICON} />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <h2 id="klinik-baslik" className="text-lg leading-snug tracking-tight">
                    {clinic?.name ?? "Klinik bilgisi"}
                  </h2>
                  {clinic && (
                    <p className="inline-flex items-center gap-1 text-sm text-ink-muted">
                      <MapPin className="size-4" {...ICON} />
                      {districtName(clinic.district)}
                    </p>
                  )}
                  {phone && (
                    <p className="tabular-nums text-ink">
                      {clinic?.phone_label === "belediye_hatti" && <span className="text-sm text-ink-muted">Belediye iletişim hattı · </span>}
                      {formatPhone(phone)}
                    </p>
                  )}
                </div>
              </div>

              {!isAdopted && (
                <>
                  {phone ? (
                    <a
                      href={telHref(phone)}
                      className="hidden min-h-14 w-full items-center justify-center gap-2 rounded-full bg-green px-6 font-display text-[19px] font-bold text-white transition hover:bg-green-hover active:scale-95 md:flex"
                    >
                      <Phone className="size-5" {...ICON} />
                      Klinikle iletişime geç
                    </a>
                  ) : (
                    <p className="text-ink-muted">Telefon bilgisi bulunamadı</p>
                  )}
                  <ShareActions whatsappHref={whatsappShareHref(`${listing.title} yuva arıyor (${districtName(listing.district)})`, url)} url={url} />
                </>
              )}
              <p className="text-sm text-ink-muted">
                Sahiplendirme görüşmesi ve teslim süreci klinikle yürütülür. Sahiplendirme ücretsizdir.
              </p>
            </aside>
          </div>
        </div>

        <Suspense fallback={null}>
          <Related id={listing.id} species={listing.species} />
        </Suspense>
      </main>

      {/* Mobil: "Klinikle iletişime geç" ekranın altında sabit (güvenli alan dahil). */}
      {phone && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-forest/10 bg-white/95 px-4 pt-3 backdrop-blur-md pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          <a
            href={telHref(phone)}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-green px-6 font-display text-[19px] font-bold text-white active:scale-95"
          >
            <Phone className="size-5" {...ICON} />
            Klinikle iletişime geç
          </a>
        </div>
      )}
    </>
  );
}

function DetailSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-[calc(var(--nav-offset)+4rem)]" aria-busy="true">
      <span className="sr-only" role="status">
        İlan yükleniyor…
      </span>
      <div className="grid gap-8 motion-safe:animate-pulse md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12" aria-hidden="true">
        <div className="aspect-[4/5] w-full rounded-[24px] bg-mint-soft" />
        <div className="flex flex-col gap-4">
          <div className="h-12 w-3/5 rounded-full bg-cream" />
          <div className="h-5 w-4/5 rounded-full bg-cream" />
          <div className="mt-4 grid grid-cols-2 gap-4">
            {Array.from({ length: 6 }, (_, k) => (
              <div key={k} className="h-10 rounded-xl bg-cream" />
            ))}
          </div>
          <div className="mt-4 h-40 rounded-2xl bg-cream" />
        </div>
      </div>
    </main>
  );
}

export default function ListingPage({ params }: Props) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ListingDetailContent params={params} />
    </Suspense>
  );
}
