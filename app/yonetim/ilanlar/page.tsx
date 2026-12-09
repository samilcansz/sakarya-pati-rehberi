import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Check, EyeOff, MapPin, MessageSquareWarning, Phone, Sparkles } from "lucide-react";
import { AdminHeading, AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { NoteAction } from "@/components/admin/note-action";
import { QuickAction } from "@/components/admin/quick-action";
import { ListingStatusBadge } from "@/components/clinic/status-badge";
import { EmptyState } from "@/components/empty-state";
import { PhotoGallery } from "@/components/listings/photo-gallery";
import { SampleBadge } from "@/components/listings/sample-badge";
import {
  approveListingAction,
  removeListingAction,
  requestChangesAction,
  setSampleAction,
} from "@/lib/actions/admin";
import { ANIMAL_SEX_LABELS, districtName, SPECIES_LABELS, TRI_STATE_LABELS } from "@/lib/constants";
import { getAdminListings, LISTING_TABS, type AdminListing, type ListingTab } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { photoUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "İlanlar" };

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-cream px-3 py-2">
      <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  );
}

/** Ziyaretçinin ilan sayfasında göreceği içerik + yönetici işlemleri. */
function ListingReview({ l }: { l: AdminListing }) {
  const photos = l.photos.map((p, i) => ({ id: p.storage_path, src: photoUrl(p.storage_path), alt: `${l.title} fotoğrafı ${i + 1}` }));
  return (
    <li className="grid gap-5 rounded-3xl bg-card p-4 shadow-soft sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <PhotoGallery photos={photos} title={l.title} />
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <ListingStatusBadge status={l.status} />
          {l.is_sample && <SampleBadge />}
          {l.clinic && l.clinic.status !== "approved" && (
            <span className="rounded-full bg-blush px-3 py-0.5 text-sm font-bold">Klinik onaylı değil: akışta görünmez</span>
          )}
        </div>
        <div>
          <h2 className="text-2xl sm:text-3xl">{l.title}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-muted">
            <span className="font-semibold text-forest">{SPECIES_LABELS[l.species]}</span>
            <span className="inline-flex items-center gap-1"><MapPin className="size-4" {...ICON} />{districtName(l.district)}</span>
            <span>Güncelleme: {formatDate(l.updated_at)}</span>
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Fact label="Yaş" value={l.age_text?.trim() || "Bilinmiyor"} />
          <Fact label="Cinsiyet" value={ANIMAL_SEX_LABELS[l.sex]} />
          <Fact label="Aşı" value={TRI_STATE_LABELS[l.vaccinated]} />
          <Fact label="Kısırlaştırma" value={TRI_STATE_LABELS[l.neutered]} />
        </dl>
        <p className="whitespace-pre-line">{l.description}</p>
        {l.health_notes && (
          <p className="whitespace-pre-line rounded-2xl bg-cream px-4 py-3">
            <span className="font-semibold">Sağlık notları: </span>
            {l.health_notes}
          </p>
        )}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-mint/50 px-4 py-3">
          <span className="font-semibold">{l.institution?.name ?? "Kurum bağlı değil"}</span>
          {l.institution?.phone && (
            <span className="inline-flex items-center gap-1"><Phone className="size-4 text-forest" {...ICON} />{formatPhone(l.institution.phone)}</span>
          )}
          {l.clinic && <span className="text-sm text-ink-muted">Başvuru adı: {l.clinic.applied_name}</span>}
        </p>
        {l.review_note && (l.status === "needs_changes" || l.status === "removed") && (
          <p className="rounded-2xl bg-blush/40 px-4 py-2">
            <span className="font-semibold">Gerekçe: </span>
            {l.review_note}
          </p>
        )}

        <div className="flex flex-wrap items-start gap-2 border-t border-cream pt-4">
          {l.status === "pending" && (
            <QuickAction action={approveListingAction.bind(null, l.id)} label="Onayla" pendingLabel="Onaylanıyor…" icon={<Check className="size-4" {...ICON} />} />
          )}
          {l.status === "pending" && (
            <NoteAction
              action={requestChangesAction.bind(null, l.id)}
              label="Düzeltme iste"
              title={`“${l.title}” için düzeltme iste`}
              description="İlan kliniğe “Düzeltme gerekli” olarak döner; klinik gerekçeyi panelinde görür ve düzeltip tekrar gönderir."
              confirmLabel="Düzeltme iste"
              icon={<MessageSquareWarning className="size-4" {...ICON} />}
            />
          )}
          {l.status !== "removed" && (
            <NoteAction
              action={removeListingAction.bind(null, l.id)}
              label="Yayından kaldır"
              title={`“${l.title}” ilanını yayından kaldır`}
              description="İlan akıştan ve ilan sayfasından kalkar; klinik düzenleyemez. Gerekçeyi panelinde görür."
              confirmLabel="Yayından kaldır"
              icon={<EyeOff className="size-4" {...ICON} />}
              danger
            />
          )}
          <QuickAction
            action={setSampleAction.bind(null, l.id, !l.is_sample)}
            label={l.is_sample ? "“Örnek ilan” işaretini kaldır" : "“Örnek ilan” olarak işaretle"}
            pendingLabel="Kaydediliyor…"
            variant="soft"
            icon={<Sparkles className="size-4" {...ICON} />}
          />
          {(l.status === "published" || l.status === "adopted") && (
            <Link href={`/ilan/${l.id}`} className="inline-flex min-h-11 items-center px-3 font-semibold text-forest underline underline-offset-4">
              İlan sayfası
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

async function Listings({ searchParams }: { searchParams: PageProps<"/yonetim/ilanlar">["searchParams"] }) {
  const sp = await searchParams;
  const tab = (LISTING_TABS.find((t) => t.value === sp.sekme)?.value ?? "bekleyen") as ListingTab;
  const listings = await getAdminListings(tab);
  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="İlan durumu">
        <ul className="flex flex-wrap gap-2">
          {LISTING_TABS.map((t) => (
            <li key={t.value}>
              <Link
                href={t.value === "bekleyen" ? "/yonetim/ilanlar" : `/yonetim/ilanlar?sekme=${t.value}`}
                aria-current={t.value === tab ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full px-4 font-semibold transition ${
                  t.value === tab ? "bg-mint text-forest" : "bg-card text-ink hover:bg-mint/60"
                }`}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {listings.length === 0 ? (
        <EmptyState message={tab === "bekleyen" ? "İncelemeyi bekleyen ilan yok." : "Bu sekmede ilan yok."} />
      ) : (
        <ul className="flex flex-col gap-5">
          {listings.map((l) => (
            <ListingReview key={l.id} l={l} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminListingsPage({ searchParams }: PageProps<"/yonetim/ilanlar">) {
  return (
    <>
      <AdminHeading title="İlanlar" />
      <AdminTabs active="ilanlar" />
      <Suspense fallback={<AdminSkeleton />}>
        <Listings searchParams={searchParams} />
      </Suspense>
    </>
  );
}
