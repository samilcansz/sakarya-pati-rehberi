import type { Metadata } from "next";
import { ListingUnavailable } from "@/components/listings/listing-unavailable";

// proxy.ts görünmeyen ilanları HTTP 404 ile buraya yönlendirir (adres çubuğu değişmez).
export const metadata: Metadata = {
  title: "İlan yayında değil",
  robots: { index: false, follow: true },
};

export default function ListingUnavailablePage() {
  return <ListingUnavailable />;
}
