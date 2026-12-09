import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminHeading, AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { InstitutionForm } from "@/components/admin/institution-form";
import { FormAlert } from "@/components/forms/form-alert";
import { saveInstitutionAction } from "@/lib/actions/admin";
import { getApplication, requireAdmin } from "@/lib/data/admin";
import { formatPhone } from "@/lib/phone";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "Yeni kurum" };

function todayInIstanbul() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

async function Content({ searchParams }: { searchParams: PageProps<"/yonetim/kurumlar/yeni">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const basvuru = typeof sp.basvuru === "string" && isUuid(sp.basvuru) ? sp.basvuru : null;
  const application = basvuru ? await getApplication(basvuru) : null;

  return (
    <div className="flex flex-col gap-5 rounded-3xl bg-card p-5 shadow-soft sm:p-8">
      {application && (
        <FormAlert tone="info">
          “{application.applied_name}” başvurusu için kurum kaydı. Kaydedince başvuru bu kuruma bağlanıp onaylanır. Başvurudaki
          bilgileri kurumsal kaynakla karşılaştır.
        </FormAlert>
      )}
      <InstitutionForm
        action={saveInstitutionAction.bind(null, { id: null, forApplication: application?.id ?? null })}
        submitLabel={application ? "Kurumu kaydet ve başvuruyu onayla" : "Kurumu kaydet"}
        cancelHref={application ? "/yonetim/basvurular" : "/yonetim/kurumlar"}
        defaults={{
          name: application?.applied_name ?? "",
          type: "veteriner_klinigi",
          district: application?.applied_district ?? "",
          address: "",
          lat: "",
          lng: "",
          phone: application ? formatPhone(application.applied_phone) : "",
          phone_label: "kurum",
          hours: "",
          acceptance_notes: "",
          website: "",
          source_url: "",
          show_in_directory: "on",
          last_checked_at: todayInIstanbul(),
        }}
      />
    </div>
  );
}

export default function NewInstitutionPage({ searchParams }: PageProps<"/yonetim/kurumlar/yeni">) {
  return (
    <>
      <AdminHeading title="Yeni kurum" />
      <AdminTabs active="kurumlar" />
      <Suspense fallback={<AdminSkeleton rows={1} />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
