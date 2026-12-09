import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingForm } from "@/components/clinic/listing-form";
import { FormBlocked, ListingFormShell, ListingFormSkeleton } from "@/components/clinic/listing-form-page";
import { createListingAction } from "@/lib/actions/listings";
import { getMyAccount } from "@/lib/data/clinic";
import { formatPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Yeni ilan", robots: { index: false } };

async function NewListingContent() {
  const { clinic } = await getMyAccount();
  if (!clinic || clinic.status !== "approved" || !clinic.institution) {
    return <FormBlocked message="İlan vermek için klinik hesabının onaylanmış olması gerekiyor." />;
  }
  const inst = clinic.institution;
  return (
    <ListingForm
      mode="create"
      action={createListingAction}
      existingPhotos={[]}
      contact={{ name: inst.name, phone: inst.phone ? formatPhone(inst.phone) : null }}
      defaults={{
        title: "",
        species: "",
        district: inst.district, // varsayılan: kliniğin ilçesi
        age_text: "",
        sex: "bilinmiyor",
        vaccinated: "bilinmiyor",
        neutered: "bilinmiyor",
        health_notes: "",
        description: "",
      }}
    />
  );
}

export default function NewListingPage() {
  return (
    <ListingFormShell title="Yeni ilan">
      <Suspense fallback={<ListingFormSkeleton />}>
        <NewListingContent />
      </Suspense>
    </ListingFormShell>
  );
}
