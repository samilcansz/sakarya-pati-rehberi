import Link from "next/link";
import { LogoMark } from "@/components/layout/logo";
import { SITE_NAME } from "@/lib/constants";
import { FooterWordmark } from "./footer-wordmark";

/**
 * Alt bilgi: 21st.dev "Wordmark Reveal Footer" düzeninden uyarlandı (bülten formu, durum göstergesi,
 * şehir saatleri ve sosyal medya ikonları alınmadı). Koyu yeşil zemin, yuvarlak üst köşeler; en altta dev "pati rehberi" yazısı.
 */
const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Rehber",
    links: [
      { label: "Veterinerler", href: "/rehber" },
      { label: "Sahiplendirme", href: "/sahiplendirme" },
      { label: "Kayıp ilanları", href: "/kayip-ilanlari" },
      { label: "İş ilanları", href: "/is-ilanlari" },
    ],
  },
  {
    title: "Keşfet",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "Haberler", href: "/haberler" },
      { label: "Hakkımızda", href: "/hakkimizda" },
    ],
  },
  {
    title: "Hesap",
    links: [
      { label: "Bireysel giriş", href: "/giris/bireysel" },
      { label: "Klinik girişi", href: "/giris/klinik" },
      { label: "Klinik başvurusu", href: "/kayit/klinik" },
    ],
  },
  {
    title: "Proje",
    links: [
      { label: "Kaynaklarımız", href: "/hakkimizda#kaynaklar" },
      { label: "KVKK Aydınlatma Metni", href: "/kvkk" },
    ],
  },
];

const LINK =
  "inline-flex min-h-9 items-center rounded-sm text-white/75 outline-none transition-colors hover:text-white focus-visible:text-white focus-visible:ring-2 focus-visible:ring-green-300 motion-reduce:transition-none";
const SMALL_LINK =
  "rounded-sm underline-offset-4 outline-none transition-colors hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-green-300 motion-reduce:transition-none";

export function SiteFooter() {
  return (
    // Beyaz zeminin üstüne oturan blok: üst köşeler yuvarlak (geçiş bandı yok). Sayfanın sonuna inilince
    // footer'ın üstünde, menünün altında beyaz bir şerit (SSS'nin sonu) kalır, footer ekranın geri kalanını doldurur.
    <footer className="relative flex min-h-[calc(100svh-96px)] flex-col overflow-hidden rounded-t-[28px] bg-forest text-white md:min-h-[calc(100svh-140px)] md:rounded-t-[40px]">
      {/* İçerik üst kenardan 72 px aşağıda başlar. Footer içeriğe göre uzunsa fazla yükseklik bağlantılar ile
          telif satırı arasına gider; içerik sığmazsa bu boşluk küçülür (en az 48 px), yazı hep aynı oranda kesilir. */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-[72px] sm:px-6">
        <div className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
          <section aria-labelledby="footer-proje" className="max-w-sm">
            <h2 id="footer-proje" aria-label={SITE_NAME}>
              <LogoMark tone="light" />
            </h2>
            <p className="mt-4 leading-relaxed text-white/75">
              Sakarya&apos;daki sokak hayvanları için veteriner, barınak ve sahiplendirme rehberi. Bir öğrenci sosyal
              sorumluluk projesi.
            </p>
          </section>

          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
            {COLUMNS.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-300">{column.title}</p>
                <ul className="mt-3 flex flex-col gap-1">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={LINK}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div aria-hidden="true" className="min-h-12 flex-1" />

        <div className="flex flex-col gap-3 border-t border-white/10 pt-5 text-sm text-white/70 md:flex-row md:items-center md:justify-between">
          <p>© 2026 {SITE_NAME}</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className={SMALL_LINK}>
              Harita verisi © OpenStreetMap katkıcıları<span className="sr-only"> (yeni sekmede açılır)</span>
            </a>
            <span aria-hidden="true">·</span>
            <span>Görseller yapay zekâ ile üretilmiştir</span>
            <span aria-hidden="true">·</span>
            <Link href="/kvkk" className={SMALL_LINK}>
              KVKK
            </Link>
          </p>
        </div>

      </div>

      {/* Yazı en altta; container'la sınırlı değil, kenarlardan ~24 px. Telif satırı ile i noktaları arası 40 px.
          Footer yazının kesildiği yerde biter. */}
      <div className="px-6 pt-10">
        <FooterWordmark text="pati rehberi" />
      </div>
    </footer>
  );
}
