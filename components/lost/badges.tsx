import { CircleCheck, Clock, Search } from "lucide-react";
import { LOST_RESOLVED_LABELS, LOST_STATUS_LABELS, type LostKind, type LostStatus } from "@/lib/constants";

const ICON = { strokeWidth: 2.5, "aria-hidden": true } as const;

/**
 * "KAYIP" (kırmızı-turuncu, koyu yazı) / "BULUNDU" (koyu yeşil, beyaz yazı) rozeti.
 * Kontrast: #F4511E üstünde koyu yazı 4.9:1, #14532D üstünde beyaz 9:1.
 */
export function KindBadge({ kind, className = "" }: { kind: LostKind; className?: string }) {
  const lost = kind === "kayip";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold uppercase tracking-wide ${
        lost ? "bg-lost text-ink" : "bg-forest text-white"
      } ${className}`}
    >
      {lost ? <Search className="size-4" {...ICON} /> : <CircleCheck className="size-4" {...ICON} />}
      {lost ? "Kayıp" : "Bulundu"}
    </span>
  );
}

/** 60 günü geçmiş ilan. */
export function StaleBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-sun px-3 py-1 text-sm font-bold text-ink ${className}`}>
      <Clock className="size-4" {...ICON} />
      Bu ilan eski olabilir
    </span>
  );
}

const STATUS_STYLES: Record<LostStatus, string> = {
  pending: "bg-peach-light text-ink",
  needs_changes: "bg-blush text-ink",
  published: "bg-mint text-forest",
  resolved: "bg-peach text-ink",
  removed: "bg-ink-muted/15 text-ink",
};

export function LostStatusBadge({ status, kind }: { status: LostStatus; kind: LostKind }) {
  const label = status === "resolved" ? LOST_RESOLVED_LABELS[kind] : LOST_STATUS_LABELS[status];
  return <span className={`inline-flex rounded-full px-3 py-0.5 text-sm font-bold ${STATUS_STYLES[status]}`}>{label}</span>;
}
