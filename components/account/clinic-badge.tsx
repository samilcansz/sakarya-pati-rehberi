import { BadgeCheck } from "lucide-react";

/** "Onaylı klinik" rozeti: klinik tarafından verilen kayıp/bulundu ve iş ilanlarında (CLAUDE.md 5C). */
export function VerifiedClinicBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-0.5 text-sm font-bold text-white ${className}`}>
      <BadgeCheck className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      Onaylı klinik
    </span>
  );
}
