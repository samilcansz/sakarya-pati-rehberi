import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingFormSkeleton } from "@/components/clinic/listing-form-page";
import { LostFormShell } from "@/components/lost/lost-form-shell";
import { SafetyNote } from "@/components/service/safety-note";
import { EditServicePostContent } from "@/components/service/service-post-pages";

export const metadata: Metadata = { title: "İş ilanını düzenle", robots: { index: false } };

async function Content({ params }: { params: PageProps<"/hesabim/is-ilani/[id]/duzenle">["params"] }) {
  const { id } = await params;
  return <EditServicePostContent id={id} portal="bireysel" />;
}

export default function EditServicePostPage({ params }: PageProps<"/hesabim/is-ilani/[id]/duzenle">) {
  return (
    <LostFormShell title="İş ilanını düzenle" portal="bireysel">
      <SafetyNote />
      <Suspense fallback={<ListingFormSkeleton />}>
        <Content params={params} />
      </Suspense>
    </LostFormShell>
  );
}
