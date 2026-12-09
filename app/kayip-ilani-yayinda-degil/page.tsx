import type { Metadata } from "next";
import { LostUnavailable } from "@/components/lost/lost-unavailable";

// proxy.ts görünmeyen kayıp ilanlarını HTTP 404 ile buraya yönlendirir (adres çubuğu değişmez).
export const metadata: Metadata = {
  title: "İlan yayında değil",
  robots: { index: false, follow: true },
};

export default function LostPostUnavailablePage() {
  return <LostUnavailable />;
}
