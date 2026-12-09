import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingForm } from "@/components/clinic/listing-form";
import { FormBlocked, ListingFormShell, ListingFormSkeleton } from "@/components/clinic/listing-form-page";
import { updateListingAction } from "@/lib/actions/listings";
import { getMyAccount, getMyListing } from "@/lib/data/clinic";
import { formatPhone } from "@/lib/phone";
import { photoUrl } from "@/lib/storage";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "İlanı düzenle", robots: { index: false } };

async function EditListingContent({ params }: { params: PageProps<"/klinik/ilan/[id]/duzenle">["params"] }) {
  const { id } = await params;
  const { clinic } = await getMyAccount();
  if (!clinic || clinic.status !== "approved" || !clinic.institution) {
    return <FormBlocked message="İlan düzenlemek için klinik hesabının onaylanmış olması gerekiyor." />;
  }
  // RLS: başka kliniğin ilanı hiç okunamaz → "bulunamadı"
  const listing = isUuid(id) ? await getMyListing(id) : null;
  if (!listing) return <FormBlocked message="İlan bulunamadı." />;
  if (listing.status === "adopted" || listing.status === "removed") {
    return <FormBlocked message="Sahiplendirilen veya yayından kaldırılan ilan düzenlenemez." />;
  }

  const inst = clinic.institution;
  return (
    <ListingForm
      mode="edit"
      action={updateListingAction.bind(null, listing.id)}
      existingPhotos={listing.photos.map((p) => ({ id: p.id, url: photoUrl(p.storage_path) }))}
      contact={{ name: inst.name, phone: inst.phone ? formatPhone(inst.phone) : null }}
      isPublished={listing.status === "published"}
      reviewNote={listing.status === "needs_changes" ? listing.review_note : null}
      defaults={{
        title: listing.title,
        species: listing.species,
        district: listing.district,
        age_text: listing.age_text ?? "",
        sex: listing.sex,
        vaccinated: listing.vaccinated,
        neutered: listing.neutered,
        health_notes: listing.health_notes ?? "",
        description: listing.description,
      }}
    />
  );
}

export default function EditListingPage({ params }: PageProps<"/klinik/ilan/[id]/duzenle">) {
  return (
    <ListingFormShell title="İlanı düzenle">
      <Suspense fallback={<ListingFormSkeleton />}>
        <EditListingContent params={params} />
      </Suspense>
    </ListingFormShell>
  );
}
