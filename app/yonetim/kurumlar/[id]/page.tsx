import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminHeading, AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { InstitutionForm } from "@/components/admin/institution-form";
import { EmptyState } from "@/components/empty-state";
import { saveInstitutionAction } from "@/lib/actions/admin";
import { getAdminInstitution } from "@/lib/data/admin";
import { formatPhone } from "@/lib/phone";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "Kurumu düzenle" };

async function Content({ params }: { params: PageProps<"/yonetim/kurumlar/[id]">["params"] }) {
  const { id } = await params;
  const i = isUuid(id) ? await getAdminInstitution(id) : null;
  if (!i) return <EmptyState message="Kurum bulunamadı." />;
  return (
    <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-8">
      <InstitutionForm
        action={saveInstitutionAction.bind(null, { id: i.id, forApplication: null })}
        submitLabel="Değişiklikleri kaydet"
        cancelHref="/yonetim/kurumlar"
        defaults={{
          name: i.name,
          type: i.type,
          district: i.district,
          address: i.address ?? "",
          lat: i.lat?.toString() ?? "",
          lng: i.lng?.toString() ?? "",
          phone: i.phone ? formatPhone(i.phone) : "",
          phone_label: i.phone_label ?? "kurum",
          hours: i.hours ?? "",
          acceptance_notes: i.acceptance_notes ?? "",
          website: i.website ?? "",
          source_url: i.source_url ?? "",
          show_in_directory: i.show_in_directory ? "on" : "",
          last_checked_at: i.last_checked_at,
        }}
      />
    </div>
  );
}

export default function EditInstitutionPage({ params }: PageProps<"/yonetim/kurumlar/[id]">) {
  return (
    <>
      <AdminHeading title="Kurumu düzenle" />
      <AdminTabs active="kurumlar" />
      <Suspense fallback={<AdminSkeleton rows={1} />}>
        <Content params={params} />
      </Suspense>
    </>
  );
}
