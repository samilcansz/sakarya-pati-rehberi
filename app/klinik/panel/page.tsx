import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Clock, ExternalLink, Pencil, Phone, Plus, ShieldAlert, XCircle } from "lucide-react";
import { AdoptButton } from "@/components/clinic/adopt-button";
import { SignOutButton } from "@/components/clinic/sign-out-button";
import { ListingStatusBadge } from "@/components/clinic/status-badge";
import { EmptyState } from "@/components/empty-state";
import { FormAlert } from "@/components/forms/form-alert";
import { PawIcon } from "@/components/icons/paw";
import { districtName } from "@/lib/constants";
import { PostRow, SectionHeader, ServiceRow } from "@/components/account/post-rows";
import { getMyAccount, getMyListings, type MyClinic, type MyListing } from "@/lib/data/clinic";
import { getMyLostPosts } from "@/lib/data/lost-pets";
import { getMyServicePosts } from "@/lib/data/service-posts";
import { CLINIC_TABS, postFormPath, type ClinicTab } from "@/lib/portal";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { photoUrl } from "@/lib/storage";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Panelim", robots: { index: false } };

const PRIMARY =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-forest px-6 font-bold text-white transition hover:bg-forest-hover active:scale-95";

const NOTICES: Record<string, string> = {
  "sifre-guncellendi": "Şifren güncellendi.",
  "ilan-gonderildi": "İlanın incelemeye alındı.",
  "degisiklik-yok": "Değişiklik yapılmadı; ilan olduğu gibi duruyor.",
};

function StatusCard({ icon, title, note, tone }: { icon: React.ReactNode; title: string; note?: string | null; tone: string }) {
  return (
    <div className={`flex flex-col gap-3 rounded-3xl p-6 shadow-soft ${tone}`}>
      <p className="flex items-center gap-3 text-xl font-bold text-ink">
        {icon}
        {title}
      </p>
      {note && (
        <p className="rounded-2xl bg-card/70 px-4 py-3">
          <span className="font-semibold">Yönetici notu: </span>
          {note}
        </p>
      )}
    </div>
  );
}

function ListingRow({ listing: l }: { listing: MyListing }) {
  const canEdit = l.status === "pending" || l.status === "needs_changes" || l.status === "published";
  const isPublic = l.status === "published" || l.status === "adopted";
  const showNote = (l.status === "needs_changes" || l.status === "removed") && l.review_note;

  return (
    <li className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:p-5">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-peach-light sm:w-40">
        {l.cover_path ? (
          <Image src={photoUrl(l.cover_path)} alt={`${l.title} fotoğrafı`} fill sizes="(min-width: 640px) 160px, 100vw" className="object-cover" />
        ) : (
          <div className="grid h-full place-items-center">
            <PawIcon className="size-10 text-peach" />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-1 line-clamp-2 text-xl" title={l.title}>
            {l.title}
          </h3>
          <ListingStatusBadge status={l.status} />
        </div>
        <p className="text-sm text-ink-muted">
          Oluşturma: {formatDate(l.created_at)}
          {l.published_at && <> · Yayın: {formatDate(l.published_at)}</>}
          {l.adopted_at && <> · Sahiplendirme: {formatDate(l.adopted_at)}</>}
        </p>
        {showNote && (
          <p className="rounded-2xl bg-blush/50 px-4 py-3 text-ink">
            <span className="font-semibold">Yönetici gerekçesi: </span>
            {l.review_note}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <Link
              href={`/klinik/ilan/${l.id}/duzenle`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-forest px-4 font-semibold text-forest transition hover:bg-mint active:scale-95"
            >
              <Pencil className="size-4" strokeWidth={2} aria-hidden="true" />
              Düzenle
            </Link>
          )}
          {l.status === "published" && <AdoptButton listingId={l.id} title={l.title} />}
          {isPublic && (
            <Link
              href={`/ilan/${l.id}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold text-forest underline decoration-mint decoration-2 underline-offset-4 hover:decoration-forest"
            >
              <ExternalLink className="size-4" strokeWidth={2} aria-hidden="true" />
              İlanı gör
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

const TAB_LABELS: Record<ClinicTab, string> = {
  sahiplendirme: "Sahiplendirme ilanlarım",
  bulunan: "Bulunan hayvan ilanlarım",
  hizmet: "Hizmet ilanlarım",
};

function PanelTabs({ active }: { active: ClinicTab }) {
  return (
    <nav aria-label="Panel sekmeleri" className="-mx-1 overflow-x-auto px-1 pb-1">
      <ul className="flex w-max gap-2">
        {CLINIC_TABS.map((t) => (
          <li key={t}>
            <Link
              href={t === "sahiplendirme" ? "/klinik/panel" : `/klinik/panel?sekme=${t}`}
              aria-current={t === active ? "page" : undefined}
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full border-2 px-4 font-semibold transition active:scale-95 ${
                t === active ? "border-forest bg-forest text-white" : "border-mint bg-card text-forest hover:bg-mint"
              }`}
            >
              {TAB_LABELS[t]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

async function LostTab({ userId }: { userId: string }) {
  const posts = await getMyLostPosts(userId);
  return (
    <section aria-labelledby="bulunan-ilanlarim" className="flex flex-col gap-4">
      <SectionHeader id="bulunan-ilanlarim" title={TAB_LABELS.bulunan} newHref={postFormPath("lost", "klinik")} />
      <p className="text-ink-muted">Kliniğe getirilen ya da bulunan, sahibi aranan hayvanlar. İlanda kliniğinin adı ve kurumsal numarası görünür.</p>
      {posts.length === 0 ? (
        <EmptyState message="Henüz bulunan hayvan ilanın yok." />
      ) : (
        <ul className="flex flex-col gap-4">
          {posts.map((p) => (
            <PostRow key={p.id} post={p} portal="klinik" />
          ))}
        </ul>
      )}
    </section>
  );
}

async function ServiceTab({ userId }: { userId: string }) {
  const posts = await getMyServicePosts(userId);
  return (
    <section aria-labelledby="hizmet-ilanlarim" className="flex flex-col gap-4">
      <SectionHeader id="hizmet-ilanlarim" title={TAB_LABELS.hizmet} newHref={postFormPath("service", "klinik")} />
      <p className="text-ink-muted">Kliniğinin verdiği gezdirme, bakım veya konaklama hizmetleri. İş ilanları akışında “Hizmet verenler” sekmesinde görünür.</p>
      {posts.length === 0 ? (
        <EmptyState message="Henüz hizmet ilanın yok." />
      ) : (
        <ul className="flex flex-col gap-4">
          {posts.map((p) => (
            <ServiceRow key={p.id} post={p} portal="klinik" />
          ))}
        </ul>
      )}
    </section>
  );
}

async function SahiplendirmeTab() {
  const listings = await getMyListings();
  return (
    <section aria-labelledby="sahiplendirme-ilanlarim" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="sahiplendirme-ilanlarim" className="flex items-center gap-2 text-2xl">
          <PawIcon className="size-5 text-peach" />
          {TAB_LABELS.sahiplendirme}
        </h2>
        <Link href="/klinik/ilan/yeni" className={PRIMARY}>
          <Plus className="size-5" strokeWidth={2} aria-hidden="true" />
          Yeni ilan
        </Link>
      </div>

      {listings.length === 0 ? (
        <EmptyState message="Henüz ilanın yok. Yuva arayan bir dostun için ilk ilanını oluştur." />
      ) : (
        <ul className="flex flex-col gap-4">
          {listings.map((l) => (
            <ListingRow key={l.id} listing={l} />
          ))}
        </ul>
      )}
    </section>
  );
}

async function ApprovedPanel({ clinic, userId, tab }: { clinic: MyClinic; userId: string; tab: ClinicTab }) {
  return (
    <div className="flex flex-col gap-6">
      {clinic.institution && (
        <div className="flex flex-col gap-1 rounded-3xl bg-card p-5 shadow-soft">
          <p className="text-sm font-semibold text-ink-muted">İlanlarında görünen klinik bilgisi</p>
          <p className="font-display text-xl font-bold text-forest">{clinic.institution.name}</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink">
            <span>{districtName(clinic.institution.district)}</span>
            {clinic.institution.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="size-4 text-forest" strokeWidth={2} aria-hidden="true" />
                {formatPhone(clinic.institution.phone)}
              </span>
            )}
          </p>
        </div>
      )}

      <PanelTabs active={tab} />

      {tab === "bulunan" ? (
        <LostTab userId={userId} />
      ) : tab === "hizmet" ? (
        <ServiceTab userId={userId} />
      ) : (
        <SahiplendirmeTab />
      )}
    </div>
  );
}

async function PanelContent({ searchParams }: { searchParams: PageProps<"/klinik/panel">["searchParams"] }) {
  const [{ userId, clinic, isAdmin }, sp] = await Promise.all([getMyAccount(), searchParams]);
  if (!userId) redirect("/giris/klinik?next=/klinik/panel");
  // Klinik başvurusu olmayan normal kullanıcı (kayıp ilanı veren) kendi sayfasına gider.
  if (!clinic && !isAdmin) redirect("/hesabim");

  const mesaj = Array.isArray(sp.mesaj) ? sp.mesaj[0] : sp.mesaj;
  const notice = mesaj ? NOTICES[mesaj] : undefined;

  let body: React.ReactNode;
  if (!clinic) {
    body = (
      <div className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-soft">
        <p className="text-lg font-semibold">Bu hesaba bağlı bir klinik başvurusu yok.</p>
        <Link href="/yonetim" className={`${PRIMARY} self-start`}>
          Yönetim paneline git
        </Link>
      </div>
    );
  } else if (clinic.status === "pending") {
    body = <StatusCard tone="bg-peach-light" icon={<Clock className="size-6 text-forest" strokeWidth={2} aria-hidden="true" />} title="Başvurun inceleniyor." />;
  } else if (clinic.status === "rejected") {
    body = <StatusCard tone="bg-blush/60" icon={<XCircle className="size-6 text-danger" strokeWidth={2} aria-hidden="true" />} title="Başvurun onaylanmadı." note={clinic.review_note} />;
  } else if (clinic.status === "suspended") {
    body = <StatusCard tone="bg-blush/60" icon={<ShieldAlert className="size-6 text-danger" strokeWidth={2} aria-hidden="true" />} title="Hesabın askıya alındı." note={clinic.review_note} />;
  } else {
    const sekme = Array.isArray(sp.sekme) ? sp.sekme[0] : sp.sekme;
    const tab = (CLINIC_TABS as readonly string[]).includes(sekme ?? "") ? (sekme as ClinicTab) : "sahiplendirme";
    body = <ApprovedPanel clinic={clinic} userId={userId} tab={tab} />;
  }

  return (
    <>
      {clinic && <p className="mb-6 font-semibold text-ink-muted">{clinic.applied_name}</p>}
      {notice && (
        <div className="mb-6">
          <FormAlert tone="success">
            <span className="inline-flex items-center gap-2">
              {notice}
              <PawIcon className="size-5 text-forest motion-safe:animate-[heart-pop_0.8s_ease-out]" />
            </span>
          </FormAlert>
        </div>
      )}
      {body}
    </>
  );
}

function PanelSkeleton() {
  return (
    <div className="flex flex-col gap-4 motion-safe:animate-pulse" aria-hidden="true">
            <div className="h-24 rounded-3xl bg-card" />
      <div className="h-40 rounded-3xl bg-card" />
      <div className="h-40 rounded-3xl bg-card" />
    </div>
  );
}

export default function PanelPage({ searchParams }: PageProps<"/klinik/panel">) {
  return (
    <>
    <PageHeader title="Panelim" width="4xl" compact actions={<SignOutButton />} />
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-10">
      <Suspense
        fallback={
          <>
            <span className="sr-only" role="status">Panel yükleniyor…</span>
            <PanelSkeleton />
          </>
        }
      >
        <PanelContent searchParams={searchParams} />
      </Suspense>
    </main>
    </>
  );
}
