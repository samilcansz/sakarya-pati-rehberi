import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingFormSkeleton } from "@/components/clinic/listing-form-page";
import { LostFormShell } from "@/components/lost/lost-form-shell";
import { SafetyNote } from "@/components/service/safety-note";
import { NewServicePostContent } from "@/components/service/service-post-pages";

export const metadata: Metadata = { title: "Hizmet ilanı ver", robots: { index: false } };

export default function NewServicePostPage() {
  return (
    <LostFormShell title="Hizmet ilanı ver" portal="klinik">
      <SafetyNote />
      <Suspense fallback={<ListingFormSkeleton />}>
        <NewServicePostContent portal="klinik" />
      </Suspense>
    </LostFormShell>
  );
}
