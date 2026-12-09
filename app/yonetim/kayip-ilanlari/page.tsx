import type { Metadata } from "next";
import Link from "next/link";
import { VerifiedClinicBadge } from "@/components/account/clinic-badge";
import { Suspense } from "react";
import { CalendarDays, Check, EyeOff, MapPin, MessageSquareWarning, Phone } from "lucide-react";
import { AdminHeading, AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { NoteAction } from "@/components/admin/note-action";
import { QuickAction } from "@/components/admin/quick-action";
import { EmptyState } from "@/components/empty-state";
import { PhotoGallery } from "@/components/listings/photo-gallery";
import { SampleBadge } from "@/components/listings/sample-badge";
import { KindBadge, LostStatusBadge } from "@/components/lost/badges";
import { approveLostPostAction, removeLostPostAction, requestLostChangesAction } from "@/lib/actions/admin";
import { districtName, SPECIES_LABELS } from "@/lib/constants";
import { getAdminLostPosts, LISTING_TABS, type AdminLostPost, type ListingTab } from "@/lib/data/admin";
import { formatDate, formatLongDate } from "@/lib/format";
import { lostDateLabel, lostPostTitle } from "@/lib/lost";
import { formatPhone } from "@/lib/phone";
import { isLocalAsset, lostPhotoUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Kayıp ilanları" };

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;

/** Ziyaretçinin ilan sayfasında göreceği içerik + yönetici işlemleri. */
function LostPostReview({ p }: { p: AdminLostPost }) {
  const title = lostPostTitle(p);
  const photos = p.photos.map((ph, i) => ({
    id: ph.storage_path,
    src: lostPhotoUrl(ph.storage_path),
    alt: `${title} fotoğrafı ${i + 1}`,
    unoptimized: isLocalAsset(ph.storage_path),
  }));
  return (
    <li className="grid gap-5 rounded-3xl bg-card p-4 shadow-soft sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <PhotoGallery photos={photos} title={title} />
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <KindBadge kind={p.kind} />
          <LostStatusBadge status={p.status} kind={p.kind} />
          {p.is_sample && <SampleBadge />}
        </div>
        <div>
          <h2 className="text-2xl sm:text-3xl">{title}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-muted">
            <span className="font-semibold text-forest">{SPECIES_LABELS[p.species]}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-4" {...ICON} />
              {districtName(p.district)}
              {p.neighborhood && <> · {p.neighborhood}</>}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-4" {...ICON} />
              {lostDateLabel(p.kind)}: {formatLongDate(p.event_date)}
            </span>
            <span>Güncelleme: {formatDate(p.updated_at)}</span>
          </p>
        </div>
        <p className="whitespace-pre-line rounded-2xl bg-cream px-4 py-3">
          <span className="font-semibold">Belirgin özellikler: </span>
          {p.distinguishing_marks}
        </p>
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
            <QuickAction action={approveLostPostAction.bind(null, p.id)} label="Onayla" pendingLabel="Onaylanıyor…" icon={<Check className="size-4" {...ICON} />} />
          )}
          {p.status === "pending" && (
            <NoteAction
              action={requestLostChangesAction.bind(null, p.id)}
              label="Düzeltme iste"
              title={`“${title}” için düzeltme iste`}
              description="İlan sahibine “Düzeltme gerekli” olarak döner; gerekçeyi Hesabım sayfasında görür ve düzeltip tekrar gönderir."
              confirmLabel="Düzeltme iste"
              icon={<MessageSquareWarning className="size-4" {...ICON} />}
              noteLabel="Gerekçe (ilan sahibine gösterilir)"
            />
          )}
          {p.status !== "removed" && (
            <NoteAction
              action={removeLostPostAction.bind(null, p.id)}
              label="Yayından kaldır"
              title={`“${title}” ilanını yayından kaldır`}
              description="İlan akıştan ve ilan sayfasından kalkar, telefon numarası silinir; ilan sahibi düzenleyemez. Gerekçeyi Hesabım sayfasında görür."
              confirmLabel="Yayından kaldır"
              icon={<EyeOff className="size-4" {...ICON} />}
              noteLabel="Gerekçe (ilan sahibine gösterilir)"
              danger
            />
          )}
          {(p.status === "published" || p.status === "resolved") && (
            <Link href={`/kayip-ilanlari/${p.id}`} className="inline-flex min-h-11 items-center px-3 font-semibold text-forest underline underline-offset-4">
              İlan sayfası
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

async function LostPosts({ searchParams }: { searchParams: PageProps<"/yonetim/kayip-ilanlari">["searchParams"] }) {
  const sp = await searchParams;
  const tab = (LISTING_TABS.find((t) => t.value === sp.sekme)?.value ?? "bekleyen") as ListingTab;
  const posts = await getAdminLostPosts(tab);
  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Kayıp ilanı durumu">
        <ul className="flex flex-wrap gap-2">
          {LISTING_TABS.map((t) => (
            <li key={t.value}>
              <Link
                href={t.value === "bekleyen" ? "/yonetim/kayip-ilanlari" : `/yonetim/kayip-ilanlari?sekme=${t.value}`}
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
        Fotoğraflarda yüz, plaka veya açık adres görünmediğinden ve açıklamada açık ev adresi olmadığından emin ol.
      </p>
      {posts.length === 0 ? (
        <EmptyState message={tab === "bekleyen" ? "İncelemeyi bekleyen kayıp ilanı yok." : "Bu sekmede ilan yok."} />
      ) : (
        <ul className="flex flex-col gap-5">
          {posts.map((p) => (
            <LostPostReview key={p.id} p={p} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminLostPostsPage({ searchParams }: PageProps<"/yonetim/kayip-ilanlari">) {
  return (
    <>
      <AdminHeading title="Kayıp ilanları" />
      <AdminTabs active="kayip" />
      <Suspense fallback={<AdminSkeleton />}>
        <LostPosts searchParams={searchParams} />
      </Suspense>
    </>
  );
}
