import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BadgeCheck, CircleAlert, Mail, MapPin, Phone, ShieldAlert, XCircle } from "lucide-react";
import { AdminHeading, AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { ApproveClinic } from "@/components/admin/approve-clinic";
import { NoteAction } from "@/components/admin/note-action";
import { EmptyState } from "@/components/empty-state";
import { FormAlert } from "@/components/forms/form-alert";
import { approveClinicAction, rejectClinicAction, suspendClinicAction } from "@/lib/actions/admin";
import { districtName, type ClinicStatus } from "@/lib/constants";
import { getApplications, getInstitutionOptions, type Application } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Başvurular" };

const FILTERS: { value: string; label: string; status: ClinicStatus | null }[] = [
  { value: "bekleyen", label: "Bekleyen", status: "pending" },
  { value: "onayli", label: "Onaylı", status: "approved" },
  { value: "reddedilen", label: "Reddedilen", status: "rejected" },
  { value: "askida", label: "Askıda", status: "suspended" },
  { value: "tumu", label: "Tümü", status: null },
];

const STATUS_BADGE: Record<ClinicStatus, { label: string; className: string }> = {
  pending: { label: "Bekliyor", className: "bg-peach-light text-ink" },
  approved: { label: "Onaylı", className: "bg-mint text-forest" },
  rejected: { label: "Reddedildi", className: "bg-blush text-ink" },
  suspended: { label: "Askıda", className: "bg-blush text-ink" },
};

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

function ApplicationCard({ a, options }: { a: Application; options: Awaited<ReturnType<typeof getInstitutionOptions>> }) {
  const badge = STATUS_BADGE[a.status];
  return (
    <li className="grid gap-5 rounded-3xl bg-card p-5 shadow-soft md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-1 text-2xl">{a.applied_name}</h2>
          <span className={`rounded-full px-3 py-0.5 text-sm font-bold ${badge.className}`}>{badge.label}</span>
        </div>
        <dl className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <dt><MapPin className="size-4 text-forest" {...ICON} /><span className="sr-only">İlçe</span></dt>
            <dd>{districtName(a.applied_district)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt><Phone className="size-4 text-forest" {...ICON} /><span className="sr-only">Kurumsal telefon</span></dt>
            <dd className="font-semibold">{formatPhone(a.applied_phone)}</dd>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <dt><Mail className="size-4 text-forest" {...ICON} /><span className="sr-only">E-posta</span></dt>
            <dd className="break-all">{a.contact_email}</dd>
            <dd className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold ${a.email_confirmed ? "bg-mint text-forest" : "bg-peach-light text-ink"}`}>
              {a.email_confirmed ? <BadgeCheck className="size-4" {...ICON} /> : <CircleAlert className="size-4" {...ICON} />}
              {a.email_confirmed ? "E-posta doğrulandı" : "E-posta doğrulanmadı"}
            </dd>
          </div>
        </dl>
        <p className="text-sm text-ink-muted">
          Başvuru: {formatDate(a.created_at)}
          {a.reviewed_at && <> · Son karar: {formatDate(a.reviewed_at)}</>}
          {a.status === "approved" && <> · {a.listing_count} ilan</>}
        </p>
        {a.institution && (
          <p className="rounded-2xl bg-mint/50 px-4 py-2">
            <span className="font-semibold">Bağlı kurum: </span>
            {a.institution.name} ({districtName(a.institution.district)})
          </p>
        )}
        {a.review_note && (
          <p className="rounded-2xl bg-blush/40 px-4 py-2">
            <span className="font-semibold">Gerekçe: </span>
            {a.review_note}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {a.status !== "approved" && (
          <ApproveClinic
            clinicId={a.id}
            district={a.applied_district}
            appliedName={a.applied_name}
            options={options}
            currentInstitutionId={a.institution?.id ?? null}
            action={approveClinicAction.bind(null, a.id)}
          />
        )}
        <div className="flex flex-wrap gap-2">
          {a.status === "pending" && (
            <NoteAction
              action={rejectClinicAction.bind(null, a.id)}
              label="Reddet"
              title={`“${a.applied_name}” başvurusunu reddet`}
              description="Klinik panelinde “Başvurun onaylanmadı.” mesajıyla birlikte bu gerekçeyi görür."
              confirmLabel="Reddet"
              icon={<XCircle className="size-4" {...ICON} />}
              danger
            />
          )}
          {a.status === "approved" && (
            <NoteAction
              action={suspendClinicAction.bind(null, a.id)}
              label="Askıya al"
              title={`“${a.applied_name}” hesabını askıya al`}
              description="Kliniğin yayındaki ilanları hemen akıştan düşer. Klinik panelinde “Hesabın askıya alındı.” mesajını ve gerekçeyi görür."
              confirmLabel="Askıya al"
              icon={<ShieldAlert className="size-4" {...ICON} />}
              danger
            />
          )}
        </div>
      </div>
    </li>
  );
}

async function Applications({ searchParams }: { searchParams: PageProps<"/yonetim/basvurular">["searchParams"] }) {
  const sp = await searchParams;
  const filter = FILTERS.find((f) => f.value === sp.durum) ?? FILTERS[0];
  const [applications, options] = await Promise.all([getApplications(filter.status), getInstitutionOptions()]);

  return (
    <div className="flex flex-col gap-5">
      {sp.mesaj === "onaylandi" && <FormAlert tone="success">Kurum kaydedildi ve başvuru onaylandı.</FormAlert>}
      <nav aria-label="Başvuru durumu" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex w-max gap-2">
          {FILTERS.map((f) => (
            <li key={f.value}>
              <Link
                href={f.value === "bekleyen" ? "/yonetim/basvurular" : `/yonetim/basvurular?durum=${f.value}`}
                aria-current={f === filter ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full px-4 font-semibold transition ${
                  f === filter ? "bg-mint text-forest" : "bg-card text-ink hover:bg-mint/60"
                }`}
              >
                {f.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {applications.length === 0 ? (
        <EmptyState message="Bu durumda başvuru yok." />
      ) : (
        <ul className="flex flex-col gap-4">
          {applications.map((a) => (
            <ApplicationCard key={a.id} a={a} options={options} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ApplicationsPage({ searchParams }: PageProps<"/yonetim/basvurular">) {
  return (
    <>
      <AdminHeading title="Başvurular" />
      <AdminTabs active="basvurular" />
      <div className="mb-5">
        <FormAlert tone="info">Klinik adı, adresi ve telefonunu kamuya açık kurumsal kaynaktan doğrulayın.</FormAlert>
      </div>
      <Suspense fallback={<AdminSkeleton />}>
        <Applications searchParams={searchParams} />
      </Suspense>
    </>
  );
}
