import { BadgeCheck, Phone } from "lucide-react";
import { formatPhone } from "@/lib/phone";

export type ClinicIdentity = { name: string; phone: string | null };

/** Klinik formlarında iletişim bölümü: kişisel telefon yok, kurumsal numara salt okunur (CLAUDE.md 5C). */
export function ClinicContactNotice({ clinic }: { clinic: ClinicIdentity }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-white p-4">
      <p className="inline-flex items-center gap-2 font-semibold text-forest">
        <BadgeCheck className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
        {clinic.name}
      </p>
      {clinic.phone ? (
        <p className="inline-flex items-center gap-2 text-lg font-bold tracking-wide">
          <Phone className="size-5 shrink-0 text-forest" strokeWidth={2} aria-hidden="true" />
          {formatPhone(clinic.phone)}
        </p>
      ) : (
        <p className="font-semibold text-danger">Kurum kaydında telefon yok. Numaranın eklenmesi için yöneticiye yaz.</p>
      )}
      <p className="text-sm text-ink-muted">
        İlanda kliniğinin kurumsal numarası ve “Onaylı klinik” rozeti gösterilir. Numara değişikliği için yöneticiye yaz.
      </p>
    </div>
  );
}
