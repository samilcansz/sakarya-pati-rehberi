import type { Metadata } from "next";
import { ServiceUnavailable } from "@/components/service/service-unavailable";

// proxy.ts görünmeyen iş ilanlarını HTTP 404 ile buraya yönlendirir (adres çubuğu değişmez).
export const metadata: Metadata = {
  title: "İlan yayında değil",
  robots: { index: false, follow: true },
};

export default function ServicePostUnavailablePage() {
  return <ServiceUnavailable />;
}
