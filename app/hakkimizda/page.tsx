import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { getNews } from "@/content/haberler";
import { ABOUT_IMAGE, DISTRICTS } from "@/lib/constants";
import { countActiveInstitutions } from "@/lib/data/institutions";
import { countPublishedListings } from "@/lib/data/listings";

export const metadata: Metadata = {
  title: "Hakkımızda",
  description:
    "Sakarya Pati Rehberi, Sakarya'daki sokak hayvanları için hazırlanmış bir öğrenci sosyal sorumluluk projesidir. Amacımız ve bilgilerin kaynakları.",
};

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

const HOW: { title: string; text: string; href: string; cta: string }[] = [
  {
    title: "Veterinerler",
    text: "İlçeni seçerek veteriner kliniklerini, barınakları ve belediye bakımevlerini bul; telefonla ara ya da yol tarifi al.",
    href: "/rehber",
    cta: "Veterinerlere göz at",
  },
  {
    title: "Sahiplendirme",
    text: "Onaylı veteriner klinikleri yuva arayan hayvanlar için fotoğraflı ilan verir. İlanlar yönetici onayından sonra yayına girer; sahiplendirme görüşmesi klinikle yapılır.",
    href: "/sahiplendirme",
    cta: "İlanları incele",
  },
  {
    title: "Kayıp ilanları",
    text: "Hayvanını kaybeden ya da sahibini arayan bir hayvan bulan herkes, basit bir hesapla fotoğraflı ilan verebilir. İlanlar yönetici onayından sonra yayına girer; ilan sahibine telefonla ulaşılır.",
    href: "/kayip-ilanlari",
    cta: "Kayıp ilanlarına bak",
  },
  {
    title: "İş ilanları",
    text: "Hayvanına bakacak ya da onu gezdirecek birini ara veya bu hizmeti verdiğini duyur. Bireysel hesapla ücretsiz ilan verebilirsin.",
    href: "/is-ilanlari",
    cta: "İş ilanlarına bak",
  },
];

type SourceLink = { name: string; label: string; href?: string };

// Rehberdeki kayıtların dayandığı kaynaklar (CLAUDE.md bölüm 8).
const GUIDE_SOURCES: SourceLink[] = [
  {
    name: "Sakarya Büyükşehir Belediyesi",
    label: "Sokak Hayvanları Geçici Bakımevi ve Rehabilitasyon Merkezi",
    href: "https://www.sakarya.bel.tr/tr/Haber/can-dostlarin-sakaryada-devasa-bir-sifa-yuvasi-var/21417",
  },
  { name: "Serdivan Belediyesi", label: "Can Dostlar sahiplendirme platformu", href: "https://candostlar.serdivan.bel.tr/" },
  {
    name: "Tarım ve Orman Bakanlığı",
    label: "Serbest veterinerlik ve veteriner laboratuvarları",
    href: "https://www.tarimorman.gov.tr/HAYGEM/Menu/66/Serbest-Veterinerlik-Ve-Veteriner-Laboratuvarlari",
  },
  { name: "OpenStreetMap", label: "Harita ve ilçe sınırı verisi (ODbL)", href: "https://www.openstreetmap.org/copyright" },
  { name: "Çevrimiçi harita servisleri", label: "Kurum adı, adres ve telefon bilgilerinin derlenmesinde" },
];

// Haberler sayfasındaki her haberin kaynağı (content/haberler.ts'den).
const NEWS_SOURCES: SourceLink[] = getNews().map((n) => ({ name: n.sourceName, label: n.title, href: n.sourceUrl }));

/** Bölüm düzeni: masaüstünde solda başlık, sağda içerik (editoryal, kutusuz). */
function Section({
  id,
  title,
  children,
  className = "",
}: {
  id: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={`py-16 sm:py-24 ${className}`}>
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-16">
        <h2 id={id} className="text-3xl tracking-tight sm:text-4xl">
          {title}
        </h2>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Rakam şeridi
// ---------------------------------------------------------------------------
function Figure({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-6 text-center sm:py-2">
      <span className="font-display text-5xl font-bold tracking-tight text-forest sm:text-6xl">{value}</span>
      <span className="text-ink-muted">{label}</span>
    </div>
  );
}

async function LiveFigures() {
  const [institutions, listings] = await Promise.all([countActiveInstitutions(), countPublishedListings()]);
  return (
    <>
      <Figure value={institutions} label="kurum rehberde" />
      <Figure value={DISTRICTS.length} label="ilçe" />
      <Figure value={listings} label="sahiplendirme ilanı yayında" />
    </>
  );
}

function Figures() {
  return (
    <section aria-labelledby="rakamlar" className="border-b border-mint bg-white py-10 sm:py-14">
      <h2 id="rakamlar" className="sr-only">
        Rakamlarla Sakarya Pati Rehberi
      </h2>
      <div className="mx-auto grid w-full max-w-5xl divide-y divide-mint px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Suspense
          fallback={
            <>
              <Figure value="…" label="kurum rehberde" />
              <Figure value={DISTRICTS.length} label="ilçe" />
              <Figure value="…" label="sahiplendirme ilanı yayında" />
            </>
          }
        >
          <LiveFigures />
        </Suspense>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Kaynak listeleri
// ---------------------------------------------------------------------------
function SourceList({ id, title, items }: { id: string; title: string; items: SourceLink[] }) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <h3 id={id} className="text-xl tracking-tight">
        {title}
      </h3>
      <ul className="mt-3 border-t border-mint">
        {items.map((s) => (
          <li key={s.name + s.label} className="border-b border-mint">
            {s.href ? (
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-11 items-start justify-between gap-3 py-3"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold text-forest group-hover:underline group-hover:underline-offset-4">{s.name}</span>
                  <span className="text-sm text-ink-muted">{s.label}</span>
                </span>
                <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-ink-muted group-hover:text-forest" {...ICON} />
                <span className="sr-only">(yeni sekmede açılır)</span>
              </a>
            ) : (
              <span className="flex min-h-11 min-w-0 flex-col py-3">
                <span className="font-semibold text-ink">{s.name}</span>
                <span className="text-sm text-ink-muted">{s.label}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AboutPage() {
  return (
    <main className="flex-1">
      <PageHeader
        title="Sakarya'daki patili dostlar için bir öğrenci projesi"
        image={{
          src: ABOUT_IMAGE,
          alt: "Gönüllünün elleri parkta sokak kedisine mama koyuyor",
          position: "68% 65%",
        }}
      >
        <p>
          Sakarya Pati Rehberi, sokak hayvanları için hazırlanmış bir öğrenci sosyal sorumluluk projesi. Yardıma ihtiyacı
          olan bir hayvan için doğru yeri bulmayı ve yuva arayanların sahiplenilmesini kolaylaştırmak istiyoruz.
        </p>
      </PageHeader>

      <Figures />

      <Section id="amac" title="Amacımız">
        <div className="flex max-w-2xl flex-col gap-5 text-lg">
          <p className="text-ink-muted">
            Sokakta yaralı bir hayvan gördüğünde ya da bir dosta yuva olmak istediğinde ilk sorun çoğu zaman nereye
            başvuracağını bilmemektir. Bu site iki işe odaklanır:
          </p>
          <ul className="flex flex-col gap-3">
            <li className="flex gap-3">
              <span className="mt-2.5 size-2 shrink-0 rounded-full bg-green" aria-hidden="true" />
              Bulunduğun ilçedeki veteriner kliniğini, barınağı veya belediye bakımevini bulmak.
            </li>
            <li className="flex gap-3">
              <span className="mt-2.5 size-2 shrink-0 rounded-full bg-peach" aria-hidden="true" />
              Onaylı veteriner kliniklerinin yuva arayan hayvanlar için verdiği ilanları göstermek.
            </li>
          </ul>
          <p className="text-base text-ink-muted">
            İlanlara bakmak için hesap gerekmez. Sahiplendirme ilanlarını yalnızca onaylı veteriner klinikleri verir; kayıp
            veya bulundu ilanı vermek için basit bir kullanıcı hesabı yeterlidir.
          </p>
        </div>
      </Section>

      <Section id="nasil" title="Nasıl çalışır?" className="bg-mint-soft">
        <ol className="border-t border-mint">
          {HOW.map((h, i) => (
            <li key={h.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 border-b border-mint py-7 sm:gap-x-8">
              <span
                aria-hidden="true"
                className="font-display text-4xl font-bold leading-none tracking-tight text-forest/20 sm:text-5xl"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="text-xl tracking-tight sm:text-2xl">{h.title}</h3>
                <p className="max-w-xl text-ink-muted">{h.text}</p>
                <Link
                  href={h.href}
                  className="inline-flex min-h-11 items-center gap-1 self-start font-semibold text-forest underline decoration-green decoration-2 underline-offset-4 hover:decoration-forest"
                >
                  {h.cta}
                  <ArrowRight className="size-4" {...ICON} />
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* /hakkimizda#kaynaklar bağlantıları doğrudan başlığa iner (scroll-margin-top: menünün altında). */}
        <Section id="kaynaklar" title="Kaynaklarımız">
          <div className="flex flex-col gap-10">
            <p className="max-w-2xl text-lg text-ink-muted">
              Veterinerler sayfasındaki bilgiler belediyelerin ve Tarım ve Orman Bakanlığının kamuya açık sayfalarından,
              kurumların kendi web sitelerinden ve çevrimiçi harita servislerinden derlenmiştir. Bilgiler değişmiş
              olabilir; gitmeden önce kurumu arayarak teyit etmenizi öneririz.
            </p>
            <div className="grid gap-10 md:grid-cols-2">
              <SourceList id="rehber-kaynaklari" title="Rehberin kaynakları" items={GUIDE_SOURCES} />
              <SourceList id="haber-kaynaklari" title="Haber kaynaklarımız" items={NEWS_SOURCES} />
            </div>
            <p className="text-sm text-ink-muted">
              Sitedeki fotoğraflar yapay zekâ ile üretilmiştir. Harita verisi ©{" "}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-forest"
              >
                OpenStreetMap katkıcıları
                <span className="sr-only"> (yeni sekmede açılır)</span>
              </a>
              .
            </p>
          </div>
        </Section>

      {/* TODO: Ekip bölümü — üyelerin adları, okulu ve bölümü gelince (izinleri alınarak) burada "Ekip" başlığıyla eklenecek. */}
    </main>
  );
}
