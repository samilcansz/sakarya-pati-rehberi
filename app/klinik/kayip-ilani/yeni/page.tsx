import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingFormSkeleton } from "@/components/clinic/listing-form-page";
import { LostFormShell } from "@/components/lost/lost-form-shell";
import { NewLostPostContent } from "@/components/lost/lost-post-pages";
import { ScamWarning } from "@/components/lost/scam-warning";

export const metadata: Metadata = { title: "Bulunan hayvan ilanı ver", robots: { index: false } };

export default function NewLostPostPage() {
  return (
    <LostFormShell title="Bulunan hayvan ilanı ver" portal="klinik">
      <ScamWarning />
      <Suspense fallback={<ListingFormSkeleton />}>
        <NewLostPostContent portal="klinik" />
      </Suspense>
    </LostFormShell>
  );
}
