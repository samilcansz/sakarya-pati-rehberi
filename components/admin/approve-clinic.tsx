"use client";

import Link from "next/link";
import { useActionState, useId, useMemo, useState } from "react";
import { Building2, Search } from "lucide-react";
import { ActionFeedback } from "@/components/admin/action-feedback";
import { inputClass } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { districtName, INSTITUTION_TYPE_LABELS, type InstitutionType } from "@/lib/constants";
import { formatPhone } from "@/lib/phone";
import { normalizeForSearch } from "@/lib/text";
import { initialFormState, type FormState } from "@/lib/validation";

export type InstitutionOption = {
  id: string;
  name: string;
  district: string;
  type: InstitutionType;
  phone: string | null;
  is_active: boolean;
};

/** Onay: aynı ilçedeki kliniklerden kurum seç (arama) veya yeni kurum kaydı oluştur. */
export function ApproveClinic({
  clinicId,
  district,
  appliedName,
  options,
  currentInstitutionId,
  action,
}: {
  clinicId: string;
  district: string;
  appliedName: string;
  options: InstitutionOption[];
  currentInstitutionId: string | null;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
}) {
  const id = useId();
  const [state, dispatch] = useActionState(action, initialFormState);
  const [query, setQuery] = useState(appliedName.split(" ")[0] ?? "");
  const [allDistricts, setAllDistricts] = useState(false);

  const filtered = useMemo(() => {
    const q = normalizeForSearch(query);
    return options
      .filter((o) => (allDistricts ? true : o.district === district))
      .filter((o) => o.type === "veteriner_klinigi" || allDistricts)
      .filter((o) => !q || normalizeForSearch(o.name).includes(q))
      .slice(0, 30);
  }, [options, query, allDistricts, district]);

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-cream p-4">
      <p className="font-bold text-forest">Onayla: kuruma bağla</p>
      <form action={dispatch} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-ara`} className="text-sm font-semibold">
            Kurum ara ({allDistricts ? "tüm ilçeler" : `${districtName(district)} klinikleri`})
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-muted" strokeWidth={2} aria-hidden="true" />
            <input
              id={`${id}-ara`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              className={`${inputClass} border-mint bg-card pl-11`}
            />
          </div>
          <label className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={allDistricts} onChange={(e) => setAllDistricts(e.currentTarget.checked)} className="size-5 accent-forest" />
            Tüm ilçelerdeki tüm kurumları göster
          </label>
        </div>

        <fieldset aria-describedby={state.fieldErrors?.institutionId ? `${id}-hata` : undefined}>
          <legend className="sr-only">Bağlanacak kurum</legend>
          {filtered.length === 0 ? (
            <p className="rounded-2xl bg-card px-4 py-3 text-ink-muted">Eşleşen kurum yok. Aşağıdan yeni kurum kaydı oluşturabilirsin.</p>
          ) : (
            <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
              {filtered.map((o) => (
                <li key={o.id}>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border-2 border-transparent bg-card px-3 py-2 has-[:checked]:border-forest">
                    <input type="radio" name="institutionId" value={o.id} defaultChecked={o.id === currentInstitutionId} className="mt-1 size-5 shrink-0 accent-forest" />
                    <span className="flex flex-col">
                      <span className="font-semibold">{o.name}</span>
                      <span className="text-sm text-ink-muted">
                        {INSTITUTION_TYPE_LABELS[o.type]} · {districtName(o.district)}
                        {o.phone && <> · {formatPhone(o.phone)}</>}
                        {!o.is_active && <> · pasif</>}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>
        {state.fieldErrors?.institutionId && (
          <p id={`${id}-hata`} className="px-2 text-sm font-semibold text-danger">
            {state.fieldErrors.institutionId}
          </p>
        )}
        <ActionFeedback state={state} />
        <SubmitButton pendingText="Onaylanıyor…">Seçili kuruma bağla ve onayla</SubmitButton>
      </form>
      <Link
        href={`/yonetim/kurumlar/yeni?basvuru=${clinicId}`}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-forest px-4 font-semibold text-forest transition hover:bg-mint active:scale-95"
      >
        <Building2 className="size-4" strokeWidth={2} aria-hidden="true" />
        Yeni kurum kaydı oluştur
      </Link>
    </div>
  );
}
