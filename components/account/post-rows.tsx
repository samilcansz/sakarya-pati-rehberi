import Link from "next/link";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { PawIcon } from "@/components/icons/paw";
import { KindBadge, LostStatusBadge } from "@/components/lost/badges";
import { LostPhoto } from "@/components/lost/lost-photo";
import { ResolveButton } from "@/components/lost/resolve-button";
import { ServiceKindBadge, ServiceStatusBadge } from "@/components/service/badges";
import { CloseServiceButton } from "@/components/service/close-button";
import { ServicePhoto } from "@/components/service/service-photo";
import { ServiceVisual } from "@/components/service/service-visual";
import { districtName, SERVICE_TYPE_LABELS } from "@/lib/constants";
import type { MyLostPost } from "@/lib/data/lost-pets";
import type { MyServicePost } from "@/lib/data/service-posts";
import { formatDate } from "@/lib/format";
import { lostPostTitle } from "@/lib/lost";
import { postFormPath, type Portal } from "@/lib/portal";

/** Hesabın kayıp/bulundu ve iş ilanı satırları: /hesabim ve /klinik/panel sekmelerinde ortak. */

export const PRIMARY =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-forest px-6 font-bold text-white transition hover:bg-forest-hover active:scale-95";

const EDIT_LINK =
  "inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-forest px-4 font-semibold text-forest transition hover:bg-mint active:scale-95";
const VIEW_LINK =
  "inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold text-forest underline decoration-mint decoration-2 underline-offset-4 hover:decoration-forest";

export function PostRow({ post: p, portal = "bireysel" }: { post: MyLostPost; portal?: Portal }) {
  const title = lostPostTitle(p);
  const canEdit = p.status === "pending" || p.status === "needs_changes" || p.status === "published";
  const isPublic = p.status === "published" || p.status === "resolved";
  const showNote = (p.status === "needs_changes" || p.status === "removed") && p.review_note;

  return (
    <li className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:p-5">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-peach-light sm:w-40">
        {p.cover_path ? (
          <LostPhoto path={p.cover_path} alt={`${title} fotoğrafı`} fill sizes="(min-width: 640px) 160px, 100vw" className="object-cover" />
        ) : (
          <div className="grid h-full place-items-center">
            <PawIcon className="size-10 text-peach" />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <KindBadge kind={p.kind} />
          <h3 className="mr-1 line-clamp-2 text-xl" title={title}>
            {title}
          </h3>
          <LostStatusBadge status={p.status} kind={p.kind} />
        </div>
        <p className="text-sm text-ink-muted">
          {districtName(p.district)} · Oluşturma: {formatDate(p.created_at)}
          {p.published_at && <> · Yayın: {formatDate(p.published_at)}</>}
          {p.resolved_at && <> · Kapanış: {formatDate(p.resolved_at)}</>}
        </p>
        {showNote && (
          <p className="rounded-2xl bg-blush/50 px-4 py-3 text-ink">
            <span className="font-semibold">Yönetici gerekçesi: </span>
            {p.review_note}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <Link href={postFormPath("lost", portal, p.id)} className={EDIT_LINK}>
              <Pencil className="size-4" strokeWidth={2} aria-hidden="true" />
              Düzenle
            </Link>
          )}
          {p.status === "published" && <ResolveButton postId={p.id} kind={p.kind} title={title} />}
          {isPublic && (
            <Link href={`/kayip-ilanlari/${p.id}`} className={VIEW_LINK}>
              <ExternalLink className="size-4" strokeWidth={2} aria-hidden="true" />
              İlanı gör
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

export function ServiceRow({ post: p, portal = "bireysel" }: { post: MyServicePost; portal?: Portal }) {
  const canEdit = p.status === "pending" || p.status === "needs_changes" || p.status === "published";
  const isPublic = p.status === "published" || p.status === "closed";
  const showNote = (p.status === "needs_changes" || p.status === "removed") && p.review_note;

  return (
    <li className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:p-5">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl sm:w-40">
        {p.cover_path ? (
          <ServicePhoto path={p.cover_path} alt={`${p.title} fotoğrafı`} fill sizes="(min-width: 640px) 160px, 100vw" className="object-cover" />
        ) : (
          <ServiceVisual type={p.service_type} />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ServiceKindBadge kind={p.kind} />
          <h3 className="mr-1 line-clamp-2 text-xl" title={p.title}>
            {p.title}
          </h3>
          <ServiceStatusBadge status={p.status} kind={p.kind} />
        </div>
        <p className="text-sm text-ink-muted">
          {SERVICE_TYPE_LABELS[p.service_type]} · {districtName(p.district)} · Oluşturma: {formatDate(p.created_at)}
          {p.published_at && <> · Yayın: {formatDate(p.published_at)}</>}
          {p.closed_at && <> · Kapanış: {formatDate(p.closed_at)}</>}
        </p>
        {showNote && (
          <p className="rounded-2xl bg-blush/50 px-4 py-3 text-ink">
            <span className="font-semibold">Yönetici gerekçesi: </span>
            {p.review_note}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <Link href={postFormPath("service", portal, p.id)} className={EDIT_LINK}>
              <Pencil className="size-4" strokeWidth={2} aria-hidden="true" />
              Düzenle
            </Link>
          )}
          {p.status === "published" && <CloseServiceButton postId={p.id} kind={p.kind} title={p.title} />}
          {isPublic && (
            <Link href={`/is-ilanlari/${p.id}`} className={VIEW_LINK}>
              <ExternalLink className="size-4" strokeWidth={2} aria-hidden="true" />
              İlanı gör
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

export function SectionHeader({ id, title, newHref }: { id: string; title: string; newHref: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id={id} className="flex items-center gap-2 text-2xl">
        <PawIcon className="size-5 text-peach" />
        {title}
      </h2>
      <Link href={newHref} className={PRIMARY}>
        <Plus className="size-5" strokeWidth={2} aria-hidden="true" />
        Yeni ilan
        <span className="sr-only"> ({title.toLocaleLowerCase("tr-TR")})</span>
      </Link>
    </div>
  );
}

