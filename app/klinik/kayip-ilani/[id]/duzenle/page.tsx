import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingFormSkeleton } from "@/components/clinic/listing-form-page";
import { LostFormShell } from "@/components/lost/lost-form-shell";
import { EditLostPostContent } from "@/components/lost/lost-post-pages";

export const metadata: Metadata = { title: "İlanı düzenle", robots: { index: false } };

async function Content({ params }: { params: PageProps<"/klinik/kayip-ilani/[id]/duzenle">["params"] }) {
  const { id } = await params;
  return <EditLostPostContent id={id} portal="klinik" />;
}

export default function EditLostPostPage({ params }: PageProps<"/klinik/kayip-ilani/[id]/duzenle">) {
  return (
    <LostFormShell title="İlanı düzenle" portal="klinik">
      <Suspense fallback={<ListingFormSkeleton />}>
        <Content params={params} />
      </Suspense>
    </LostFormShell>
  );
}
