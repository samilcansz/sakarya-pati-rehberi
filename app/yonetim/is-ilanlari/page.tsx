import type { Metadata } from "next";
import Link from "next/link";
import { VerifiedClinicBadge } from "@/components/account/clinic-badge";
import { Suspense } from "react";
import { CalendarRange, Check, EyeOff, MapPin, MessageSquareWarning, Phone, Wallet } from "lucide-react";
import { AdminHeading, AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { NoteAction } from "@/components/admin/note-action";
import { QuickAction } from "@/components/admin/quick-action";
import { EmptyState } from "@/components/empty-state";
import { PhotoGallery } from "@/components/listings/photo-gallery";
import { SampleBadge } from "@/components/listings/sample-badge";
import { ServiceKindBadge, ServiceStatusBadge, ServiceTypeBadge } from "@/components/service/badges";
import { ServiceVisual } from "@/components/service/service-visual";
import { approveServicePostAction, removeServicePostAction, requestServiceChangesAction } from "@/lib/actions/admin";
import { districtName, SERVICE_SPECIES_LABELS } from "@/lib/constants";
import { getAdminServicePosts, LISTING_TABS, type AdminServicePost, type ListingTab } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { scheduleText } from "@/lib/service";
import { isLocalAsset, servicePhotoUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "İş ilanları" };

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

/** Ziyaretçinin ilan sayfasında göreceği içerik + yönetici işlemleri. */
function ServicePostReview({ p }: { p: AdminServicePost }) {
  const photos = p.photos.map((ph, i) => ({
    id: ph.storage_path,
    src: servicePhotoUrl(ph.storage_path),
    alt: `${p.title} fotoğrafı ${i + 1}`,
    unoptimized: isLocalAsset(ph.storage_path),
  }));
  return (
    <li className="grid gap-5 rounded-3xl bg-card p-4 shadow-soft sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {photos.length > 0 ? (
        <PhotoGallery photos={photos} title={p.title} />
      ) : (
        <div className="flex flex-col gap-2">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-3xl">
            <ServiceVisual type={p.service_type} />
          </div>
          <p className="text-center text-sm text-ink-muted">Fotoğraf eklenmemiş</p>
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <ServiceKindBadge kind={p.kind} />
          <ServiceTypeBadge type={p.service_type} />
          <ServiceStatusBadge status={p.status} kind={p.kind} />
          {p.is_sample && <SampleBadge />}
        </div>
        <div>
          <h2 className="text-2xl sm:text-3xl">{p.title}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-muted">
            <span className="font-semibold text-forest">{SERVICE_SPECIES_LABELS[p.species]}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-4" {...ICON} />
              {districtName(p.district)}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarRange className="size-4" {...ICON} />
              {scheduleText(p)}
            </span>
            {p.price_text && (
              <span className="inline-flex items-center gap-1">
                <Wallet className="size-4" {...ICON} />
                {p.price_text}
              </span>
            )}
            <span>Güncelleme: {formatDate(p.updated_at)}</span>
          </p>
        </div>
        <p className="whitespace-pre-line">{p.description}</p>
        {p.clinic && (
          <p className="flex flex-wrap items-center gap-2">
            <VerifiedClinicBadge />
            <span className="font-semibold text-forest">{p.clinic.name}</span>
          </p>
        )}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-mint/50 px-4 py-3">
          <span className="font-semibold">İlanda gösterilecek telefon:</span>
          {p.clinic ? (
            p.clinic.phone ? (
              <span className="inline-flex items-center gap-1">
                <Phone className="size-4 text-forest" {...ICON} />
                {formatPhone(p.clinic.phone)} (kliniğin kurumsal numarası)
              </span>
            ) : (
              <span className="text-ink-muted">Kurum kaydında telefon yok</span>
            )
          ) : p.contact_phone ? (
            <span className="inline-flex items-center gap-1">
              <Phone className="size-4 text-forest" {...ICON} />
              {formatPhone(p.contact_phone)}
            </span>
          ) : (
            <span className="text-ink-muted">{p.is_sample ? "Örnek ilan — arama kapalı" : "Yok (ilan kapatıldı veya kaldırıldı)"}</span>
          )}
        </p>
        {p.review_note && (p.status === "needs_changes" || p.status === "removed") && (
          <p className="rounded-2xl bg-blush/40 px-4 py-2">
            <span className="font-semibold">Gerekçe: </span>
            {p.review_note}
          </p>
        )}

        <div className="flex flex-wrap items-start gap-2 border-t border-cream pt-4">
          {p.status === "pending" && (
            <QuickAction action={approveServicePostAction.bind(null, p.id)} label="Onayla" pendingLabel="Onaylanıyor…" icon={<Check className="size-4" {...ICON} />} />
          )}
          {p.status === "pending" && (
            <NoteAction
              action={requestServiceChangesAction.bind(null, p.id)}
              label="Düzeltme iste"
              title={`“${p.title}” için düzeltme iste`}
              description="İlan sahibine “Düzeltme gerekli” olarak döner; gerekçeyi Hesabım sayfasında görür ve düzeltip tekrar gönderir."
              confirmLabel="Düzeltme iste"
              icon={<MessageSquareWarning className="size-4" {...ICON} />}
              noteLabel="Gerekçe (ilan sahibine gösterilir)"
            />
          )}
          {p.status !== "removed" && (
            <NoteAction
              action={removeServicePostAction.bind(null, p.id)}
              label="Yayından kaldır"
              title={`“${p.title}” ilanını yayından kaldır`}
              description="İlan akıştan ve ilan sayfasından kalkar, telefon numarası silinir; ilan sahibi düzenleyemez. Gerekçeyi Hesabım sayfasında görür."
              confirmLabel="Yayından kaldır"
              icon={<EyeOff className="size-4" {...ICON} />}
              noteLabel="Gerekçe (ilan sahibine gösterilir)"
              danger
            />
          )}
          {(p.status === "published" || p.status === "closed") && (
            <Link href={`/is-ilanlari/${p.id}`} className="inline-flex min-h-11 items-center px-3 font-semibold text-forest underline underline-offset-4">
              İlan sayfası
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

async function ServicePosts({ searchParams }: { searchParams: PageProps<"/yonetim/is-ilanlari">["searchParams"] }) {
  const sp = await searchParams;
  const tab = (LISTING_TABS.find((t) => t.value === sp.sekme)?.value ?? "bekleyen") as ListingTab;
  const posts = await getAdminServicePosts(tab);
  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="İş ilanı durumu">
        <ul className="flex flex-wrap gap-2">
          {LISTING_TABS.map((t) => (
            <li key={t.value}>
              <Link
                href={t.value === "bekleyen" ? "/yonetim/is-ilanlari" : `/yonetim/is-ilanlari?sekme=${t.value}`}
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
      <p className="rounded-2xl bg-peach-light px-4 py-3 text-ink">
        Başlıkta ve açıklamada kişi adı, açık adres veya site dışı ödeme talebi olmadığından; fotoğraflarda yüz, plaka veya
        adres görünmediğinden emin ol.
      </p>
      {posts.length === 0 ? (
        <EmptyState message={tab === "bekleyen" ? "İncelemeyi bekleyen iş ilanı yok." : "Bu sekmede ilan yok."} />
      ) : (
        <ul className="flex flex-col gap-5">
          {posts.map((p) => (
            <ServicePostReview key={p.id} p={p} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminServicePostsPage({ searchParams }: PageProps<"/yonetim/is-ilanlari">) {
  return (
    <>
      <AdminHeading title="İş ilanları" />
      <AdminTabs active="is" />
      <Suspense fallback={<AdminSkeleton />}>
        <ServicePosts searchParams={searchParams} />
      </Suspense>
    </>
  );
}
