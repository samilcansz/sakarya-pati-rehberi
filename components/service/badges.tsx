import { BedDouble, Dog, Handshake, House, PawPrint, Search, type LucideIcon } from "lucide-react";
import {
  SERVICE_CLOSED_LABELS,
  SERVICE_KIND_BADGES,
  SERVICE_STATUS_LABELS,
  SERVICE_TYPE_LABELS,
  type ServiceKind,
  type ServiceStatus,
  type ServiceType,
} from "@/lib/constants";

const ICON = { strokeWidth: 2.5, "aria-hidden": true } as const;

export const SERVICE_TYPE_ICONS: Record<ServiceType, LucideIcon> = {
  gezdirme: Dog,
  evde_bakim: House,
  konaklama: BedDouble,
  diger: PawPrint,
};

/** "Bakıcı aranıyor" (açık mavi) / "Hizmet veriyor" (açık yeşil). İkisi de koyu yazı (AA). */
export function ServiceKindBadge({ kind, className = "" }: { kind: ServiceKind; className?: string }) {
  const seeking = kind === "arayan";
  const Icon = seeking ? Search : Handshake;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${
        seeking ? "bg-sky text-ink" : "bg-mint text-forest"
      } ${className}`}
    >
      <Icon className="size-4" {...ICON} />
      {SERVICE_KIND_BADGES[kind]}
    </span>
  );
}

/** Hizmet türü rozeti (koyu yeşil zemin, beyaz yazı: 9:1). */
export function ServiceTypeBadge({ type, className = "" }: { type: ServiceType; className?: string }) {
  const Icon = SERVICE_TYPE_ICONS[type];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-sm font-bold text-white ${className}`}>
      <Icon className="size-4" {...ICON} />
      {SERVICE_TYPE_LABELS[type]}
    </span>
  );
}

const STATUS_STYLES: Record<ServiceStatus, string> = {
  pending: "bg-peach-light text-ink",
  needs_changes: "bg-blush text-ink",
  published: "bg-mint text-forest",
  closed: "bg-peach text-ink",
  removed: "bg-ink-muted/15 text-ink",
};

export function ServiceStatusBadge({ status, kind }: { status: ServiceStatus; kind: ServiceKind }) {
  const label = status === "closed" ? SERVICE_CLOSED_LABELS[kind] : SERVICE_STATUS_LABELS[status];
  return <span className={`inline-flex rounded-full px-3 py-0.5 text-sm font-bold ${STATUS_STYLES[status]}`}>{label}</span>;
}
