import type { Metadata, Viewport } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SITE_NAME } from "@/lib/constants";
import "./globals.css";

// Türkçe karakterler (ğ, ş, ı, İ) latin-ext alt kümesindedir.
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"], // 800: alt bilgideki "PATİ" yazısı
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"], // ana sayfa carousel'indeki alıntı italik
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description:
    "Sakarya'daki veteriner kliniklerini, barınakları ve bakımevlerini bul; yuva arayan hayvanların ilanlarını incele.",
  // Varsayılan paylaşım görseli: app/opengraph-image.png (ilan sayfaları kendi kapak görselini kullanır).
  openGraph: { siteName: SITE_NAME, locale: "tr_TR", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#14532D",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scroll-behavior: Next.js sayfa geçişlerinde yumuşak kaydırmayı geçici kapatır (yalnızca #çapa linkleri kayar).
    <html lang="tr" data-scroll-behavior="smooth" className={`${outfit.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#icerik"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-white"
        >
          İçeriğe geç
        </a>
        <SiteHeader />
        {/* Üst menü sabit konumlu ve yüzer: sayfalar en üstten başlar; her sayfanın üst bölümü (PageHeader veya ana sayfa
            hero'su) menünün altında kalsın diye --nav-offset kadar üst boşluk verir. */}
        <div id="icerik" className="flex flex-1 flex-col">
          {children}
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
