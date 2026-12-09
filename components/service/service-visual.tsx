import { BedDouble, Footprints, Home, Sparkles, type LucideIcon } from "lucide-react";
import type { ServiceType } from "@/lib/constants";

/** Fotoğrafsız iş ilanında hizmet türüne göre ikon. */
export const SERVICE_VISUAL_ICONS: Record<ServiceType, LucideIcon> = {
  gezdirme: Footprints,
  evde_bakim: Home,
  konaklama: BedDouble,
  diger: Sparkles,
};

/** Fotoğrafsız iş ilanı için sade açık yeşil alan + hizmet türü ikonu (dekoratif). */
export function ServiceVisual({ type, className = "", iconClassName = "size-10" }: { type: ServiceType; className?: string; iconClassName?: string }) {
  const Icon = SERVICE_VISUAL_ICONS[type];
  return (
    <div className={`grid h-full w-full place-items-center bg-mint-soft ${className}`} aria-hidden="true">
      <Icon className={`text-green-hover/70 ${iconClassName}`} strokeWidth={1.75} />
    </div>
  );
}
