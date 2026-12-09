import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BadgeCheck,
  LayoutDashboard,
  Wallet,
} from "lucide-react";
import { AdoptionCarousel, type AdoptionCarouselItem } from "@/components/home/adoption-carousel";
import { DistrictExplorer, DistrictMapSkeleton } from "@/components/home/district-explorer";
import { FaqAccordion, type FaqItem } from "@/components/home/faq-accordion";
import { Reveal } from "@/components/decor/reveal";
import { Button } from "@/components/ui/button";
import { PawIcon } from "@/components/icons/paw";
import { DISTRICTS, HERO_IMAGE, SPECIES_LABELS, districtName } from "@/lib/constants";
import { excerpt } from "@/lib/excerpt";
import { photoUrl } from "@/lib/storage";
import { countActiveInstitutions, getDistrictOverview } from "@/lib/data/institutions";
import { countPublishedListings, getCarouselListings } from "@/lib/data/listings";

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

// ---------------------------------------------------------------------------
// 1. Hero
// ---------------------------------------------------------------------------
async function HeroCount() {
  return <>{await countActiveInstitutions()}</>;
}

function Hero() {
  return (
    // Alt köşeleri yuvarlak; köşelerin arkasında alttaki harita bölümünün açık yeşil zemini görünür.
    <div className="bg-mint-soft">
      <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden rounded-b-[28px] bg-ink lg:min-h-[92svh] lg:justify-center lg:rounded-b-[40px]">
        {/* Yapay zekâ ile üretilmiş yatay görsel (16:9): köpek ~%60–73, kedi ~%75–92 yatay konumda, sol taraf boş.
            Mobilde (dikey kırpma, görünen genişlik ~%26) %79: köpeğin yüzü ve kedi kadrajda kalır. Geniş ekranda %70. */}
        <Image
          src={HERO_IMAGE}
          alt="Parkta çimenlerin üzerinde yan yana oturan, kulağında sarı küpe olan bir sokak köpeği ve tekir kedi"
          fill
          preload
          sizes="100vw"
          className="-z-10 object-cover object-[79%_center] lg:object-[70%_center]"
        />
        {/* Okunurluk: mobilde alttan yukarı, geniş ekranda yalnızca sol yarıda koyu geçiş (hayvanlar kararmaz; yeşil katman yok). */}
        <div className="absolute inset-x-0 bottom-0 -z-10 h-[70%] bg-linear-to-t from-black/65 via-black/40 to-transparent lg:hidden" aria-hidden="true" />
        <div className="absolute inset-y-0 left-0 -z-10 hidden w-3/5 bg-linear-to-r from-black/55 via-black/30 to-transparent lg:block" aria-hidden="true" />

        {/* Üst menü fotoğrafın üstünde duruyor: içerik üstten menü yüksekliği + boşlukla başlar. */}
        <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-[calc(var(--nav-offset)+3rem)] sm:pb-20 lg:pt-[calc(var(--nav-offset)+2rem)]">
          <div className="flex max-w-[44rem] flex-col">
            <h1 className="font-display text-[clamp(44px,6vw,84px)] font-semibold leading-[1.02] tracking-[-0.03em] text-white [text-shadow:0_1px_24px_rgba(0,0,0,0.25)]">
              Sakarya&apos;da patili dostlara yardım et
            </h1>
            <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-white/85 sm:text-xl">
              Bulunduğun ilçedeki veteriner kliniklerini, barınakları ve bakımevlerini bul; yuva arayan hayvanların ilanlarını
              incele.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button href="/rehber" variant="solid-light" iconRight={<ArrowRight {...ICON} />} className="w-full sm:w-auto">
                Veteriner bul
              </Button>
              <Button href="/sahiplendirme" variant="glass" className="w-full sm:w-auto">
                Sahiplendirme ilanları
              </Button>
            </div>
            <p className="mt-6 text-sm text-white/70">
              <Suspense fallback="…">
                <HeroCount />
              </Suspense>{" "}
              kurum · {DISTRICTS.length} ilçe · Tamamen ücretsiz
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. İlçe seçimi
// ---------------------------------------------------------------------------
function DistrictPicker() {
  return (
    // Bölüm hep görünür (açık yeşil zemin, tam genişlik); kaydırınca yalnızca içerik belirir.
    <section id="ilce-secimi" aria-labelledby="ilce-sec" className="scroll-mt-4 bg-mint-soft py-24 sm:py-32">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 sm:gap-16">
        <Reveal className="flex max-w-2xl flex-col gap-4">
          <h2 id="ilce-sec" className="text-4xl leading-tight tracking-tight sm:text-5xl">
            Sakarya&apos;nın 16 ilçesinde yardım yakınında
          </h2>
          <p className="text-lg text-ink-muted">
            Haritadan ilçeni seç; oradaki veteriner kliniklerini, barınakları ve bakımevlerini gör.
          </p>
        </Reveal>
        <Reveal>
          <Suspense fallback={<DistrictMapSkeleton />}>
            <DistrictExplorerContent />
          </Suspense>
        </Reveal>
      </div>
    </section>
  );
}

async function DistrictExplorerContent() {
  const overview = await getDistrictOverview();
  return <DistrictExplorer overview={overview} />;
}

// ---------------------------------------------------------------------------
// 4. Yeni ilanlar
// ---------------------------------------------------------------------------
async function LatestListingsContent() {
  const listings = await getCarouselListings(6);

  if (listings.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-[28px] bg-white px-6 py-12 text-center shadow-soft sm:px-12">
        <p className="font-display text-2xl font-bold text-forest">Yakında yuva arayan dostlarımız burada olacak</p>
        <Link
          href="/kayit/klinik"
          className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-forest underline decoration-forest/30 decoration-2 underline-offset-4 hover:decoration-forest"
        >
          Klinik misin? İlan ver
          <ArrowRight className="size-4" {...ICON} />
        </Link>
      </div>
    );
  }

  const items: AdoptionCarouselItem[] = listings.map((l) => ({
    id: l.id,
    name: l.title,
    quote: excerpt(l.description, 160),
    meta: [SPECIES_LABELS[l.species], l.age_text?.trim(), districtName(l.district)].filter(Boolean).join(" · "),
    clinic: l.clinic_name,
    image: l.cover_path ? photoUrl(l.cover_path) : null,
    alt: l.cover_alt?.trim() || `${l.title} fotoğrafı`,
    isSample: l.is_sample,
    href: `/ilan/${l.id}`,
  }));
  return <AdoptionCarousel items={items} />;
}

function CarouselSkeleton() {
  return (
    <div className="flex justify-center" aria-hidden="true">
      <div className="h-[560px] w-full max-w-[400px] rounded-[28px] bg-white/70 shadow-soft motion-safe:animate-pulse md:h-[460px] md:max-w-[640px] xl:h-[513px] xl:max-w-[762px]" />
    </div>
  );
}

function LatestListings() {
  return (
    // Harita bölümünün açık yeşilinden (#F0FDF4) krem zemine (#FFF8EE) yumuşak geçiş.
    <section aria-labelledby="yeni-ilanlar" className="relative bg-ivory pb-24 pt-20 sm:pb-28 sm:pt-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-linear-to-b from-mint-soft to-ivory" aria-hidden="true" />
      <div className="relative mx-auto mb-10 flex w-full max-w-6xl flex-col gap-4 px-4 sm:mb-12 md:flex-row md:items-end md:justify-between">
        <Reveal className="flex max-w-2xl flex-col gap-3">
          <h2 id="yeni-ilanlar" className="text-4xl leading-tight tracking-tight sm:text-5xl">
            Yuva arayan dostlarımız
          </h2>
          <p className="text-lg text-ink-muted">Onaylı veteriner kliniklerinin en yeni sahiplendirme ilanları.</p>
        </Reveal>
        <Link
          href="/sahiplendirme"
          className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start font-semibold text-forest underline decoration-forest/30 decoration-2 underline-offset-4 hover:decoration-forest md:self-auto"
        >
          Tüm ilanları gör
          <ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5" {...ICON} />
        </Link>
      </div>
      <div className="relative px-2 sm:px-4">
        <Suspense fallback={<CarouselSkeleton />}>
          <LatestListingsContent />
        </Suspense>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 5. Rakamlar (veritabanından canlı)
// ---------------------------------------------------------------------------
function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <span className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl">{value}</span>
      <span className="text-lg font-medium text-white/85">{label}</span>
    </div>
  );
}

async function LiveStats() {
  const [institutions, listings] = await Promise.all([countActiveInstitutions(), countPublishedListings()]);
  return (
    <>
      <Stat value={institutions} label="kurum rehberde" />
      <Stat value={listings} label="ilan yayında" />
    </>
  );
}

function Stats() {
  return (
    <section aria-labelledby="rakamlar" className="relative overflow-hidden bg-forest py-16 sm:py-20">
      <h2 id="rakamlar" className="sr-only">
        Rakamlarla Sakarya Pati Rehberi
      </h2>
      <PawIcon className="pointer-events-none absolute -left-8 top-6 size-40 -rotate-12 text-white opacity-[0.06]" />
      <PawIcon className="pointer-events-none absolute -right-6 bottom-2 size-32 rotate-12 text-white opacity-[0.06]" />
      <Reveal className="relative mx-auto grid w-full max-w-5xl gap-10 px-4 sm:grid-cols-3">
        <Stat value={DISTRICTS.length} label="ilçe" />
        <Suspense
          fallback={
            <>
              <Stat value="…" label="kurum rehberde" />
              <Stat value="…" label="ilan yayında" />
            </>
          }
        >
          <LiveStats />
        </Suspense>
      </Reveal>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 6. Klinikler için
// ---------------------------------------------------------------------------
const CLINIC_POINTS = [
  { title: "Ücretsiz", text: "İlan vermek ve hesabını kullanmak tamamen ücretsiz.", icon: Wallet },
  { title: "Onaylı hesap", text: "Bilgilerin kurumsal kaynaklardan doğrulanır, ilanında onaylı adın görünür.", icon: BadgeCheck },
  { title: "İlanını kolayca yönet", text: "Fotoğraflı ilan ekle, düzenle, yuva bulunca “sahiplendirildi” işaretle.", icon: LayoutDashboard },
];

function ForClinics() {
  return (
    <section aria-labelledby="klinikler" className="relative bg-mint-soft pb-24 pt-16 sm:pb-28 sm:pt-24">
      {/* Alttaki krem şeride yumuşak geçiş */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-b from-mint-soft to-ivory" aria-hidden="true" />
      <Reveal className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 md:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[5/4] w-full overflow-hidden rounded-3xl bg-mint">
          <Image
            src="/images/veteriner.webp"
            alt="Veteriner hekimin elleri muayene masasında sakin bir tekir kediyi tutuyor"
            fill
            sizes="(min-width: 1152px) 552px, (min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h2 id="klinikler" className="text-3xl tracking-tight sm:text-4xl lg:text-5xl">
              Veteriner kliniği misin?
            </h2>
            <p className="text-lg text-ink-muted">Yuva arayan dostların ilanlarını Sakarya&apos;daki hayvanseverlere ulaştır.</p>
          </div>
          <ul className="divide-y divide-mint border-y border-mint">
            {CLINIC_POINTS.map((p) => (
              <li key={p.title} className="flex items-start gap-4 py-4">
                <p.icon className="mt-0.5 size-[22px] shrink-0 text-green" {...ICON} />
                <span className="flex flex-col gap-0.5">
                  <span className="font-semibold text-forest">{p.title}</span>
                  <span className="text-ink-muted">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button href="/kayit/klinik" iconRight={<ArrowRight {...ICON} />} className="w-full sm:w-auto">
              Klinik başvurusu yap
            </Button>
            <Link
              href="/giris/klinik"
              className="inline-flex min-h-12 items-center justify-center px-4 font-semibold text-forest underline decoration-green decoration-2 underline-offset-4"
            >
              Hesabın var mı? Giriş yap
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/** Klinik bölümünün altındaki ince şerit: bireysel hesaba yönlendirir. */
function IndividualStrip() {
  return (
    <aside aria-label="Bireysel hesap" className="bg-ivory px-4 py-6">
      <p className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-x-3 gap-y-1 text-center text-ink sm:flex-row">
        <span>Hayvanını mı kaybettin ya da bakıcı mı arıyorsun? Ücretsiz bireysel hesap aç, ilan ver.</span>
        <Link
          href="/kayit/bireysel"
          className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-forest underline decoration-forest/30 decoration-2 underline-offset-4 hover:decoration-forest"
        >
          Hesap aç
          <ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5" {...ICON} />
        </Link>
      </p>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// 7. SSS
// ---------------------------------------------------------------------------
/** Cevaplardaki sayfa bağlantıları. */
function A({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest">
      {children}
    </Link>
  );
}

const FAQ: FaqItem[] = [
  {
    q: "Sakarya Pati Rehberi ne işe yarar?",
    a: (
      <>
        Sakarya&apos;daki veteriner kliniklerini, barınakları ve bakımevlerini ilçe ilçe bulmana yardım eder (
        <A href="/rehber">Veterinerler</A>). Onaylı kliniklerin <A href="/sahiplendirme">sahiplendirme ilanlarını</A>,{" "}
        <A href="/kayip-ilanlari">kayıp ve bulundu ilanlarını</A> ve <A href="/is-ilanlari">bakıcı–gezdirici ilanlarını</A> bir
        arada gösterir. Bir öğrenci sosyal sorumluluk projesidir.
      </>
    ),
  },
  {
    q: "Bir hayvanı nasıl sahiplenebilirim?",
    a: (
      <>
        <A href="/sahiplendirme">Sahiplendirme</A> sayfasında ilanı aç ve “Klinikle iletişime geç” düğmesiyle ilanı veren
        kliniği ara. Görüşme, koşullar ve teslim klinikle yürütülür; site bu sürece aracılık etmez. İlanlara bakmak ve klinikle
        iletişime geçmek için hesap gerekmez.
      </>
    ),
  },
  {
    q: "Rehberdeki bilgiler nereden geliyor?",
    a: (
      <>
        <A href="/rehber">Veterinerler</A> sayfasındaki bilgiler belediyelerin, Tarım ve Orman Bakanlığının ve kurumların
        kendi web sitelerinden ve çevrimiçi harita servislerinden derlenir (<A href="/hakkimizda#kaynaklar">Kaynaklarımız</A>).
        Bilgiler değişmiş olabilir; gitmeden önce kurumu arayarak teyit etmeni öneririz.
      </>
    ),
  },
  {
    q: "Hayvanımı kaybettim, ne yapmalıyım?",
    a: (
      <>
        <A href="/kayip-ilanlari">Kayıp İlanları</A> sayfasından fotoğraflı ilan ver; bunun için ücretsiz bir{" "}
        <A href="/kayit/bireysel">bireysel hesap</A> gerekir ve ilan yönetici onayından sonra yayına girer. Yakındaki veteriner
        kliniklerine ve belediyeye de haber ver (<A href="/rehber">Veterinerler</A>). Hayvanını bulduğunu söyleyip önceden para
        isteyenlere dikkat et; ödeme yapmadan önce hayvanı gör.
      </>
    ),
  },
  {
    q: "Bakıcı veya gezdirici ilanlarında nelere dikkat etmeliyim?",
    a: (
      <>
        Site <A href="/is-ilanlari">İş İlanları</A>&apos;nı verenlerin kimliğini doğrulamaz. Görüşmeden önce tanışın, referans
        isteyin, ödemeyi hizmetten sonra yapın ve evinizin anahtarını tanımadığınız kişiye vermeyin.
      </>
    ),
  },
  {
    q: "Veteriner kliniği olarak nasıl ilan veririm?",
    a: (
      <>
        <A href="/kayit/klinik">Klinik başvurusu</A> yap ve e-posta adresini doğrula. Yönetici bilgilerini kurumsal
        kaynaklardan kontrol edip hesabını onaylar. Sonra <A href="/klinik/panel">klinik panelinden</A> ilan verirsin; her ilan
        yayına girmeden önce incelenir.
      </>
    ),
  },
  {
    q: "Sokakta yaralı bir hayvan bulursam ne yapmalıyım?",
    a: (
      <>
        Hayvanı korkutmadan güvenli bir yere al ya da başında bekle. En yakın veteriner kliniğini veya belediyeyi ara;{" "}
        <A href="/rehber">Veterinerler</A> sayfasında ilçeni seçerek telefon numarasına ve yol tarifine ulaşabilirsin. Kendin
        ilaç verme; ne yapman gerektiğini veterinere danış.
      </>
    ),
  },
];

function Faq() {
  return (
    <section aria-labelledby="sss" className="relative bg-white py-20 sm:py-28">
      {/* Üstteki krem şeritten beyaza yumuşak geçiş */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-ivory to-white" aria-hidden="true" />
      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 md:grid-cols-[minmax(0,35fr)_minmax(0,65fr)] md:gap-16">
        <Reveal className="flex flex-col gap-4 md:sticky md:top-28 md:self-start">
          <h2 id="sss" className="text-4xl leading-tight tracking-tight sm:text-5xl">
            Sık sorulan sorular
          </h2>
          <p className="text-lg text-ink-muted">Rehber, ilanlar ve hesaplar hakkında kısa cevaplar.</p>
          <Link
            href="/hakkimizda"
            className="group inline-flex min-h-11 items-center gap-1.5 self-start font-semibold text-forest underline decoration-forest/30 decoration-2 underline-offset-4 hover:decoration-forest"
          >
            Cevabını bulamadın mı? Hakkımızda sayfasına göz at
            <ArrowRight className="size-4 shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5" {...ICON} />
          </Link>
        </Reveal>
        <Reveal>
          <FaqAccordion items={FAQ} />
        </Reveal>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    // Negatif margin: layout'taki menü boşluğunu geri alır, hero fotoğrafı sayfanın en üstünden başlar.
    <main className="flex flex-1 flex-col">
      <Hero />
      <DistrictPicker />
      <LatestListings />
      <Stats />
      <ForClinics />
      <IndividualStrip />
      <Faq />
    </main>
  );
}
