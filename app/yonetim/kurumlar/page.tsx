import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { AdminHeading, AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { QuickAction } from "@/components/admin/quick-action";
import { EmptyState } from "@/components/empty-state";
import { inputClass } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { setInstitutionActiveAction } from "@/lib/actions/admin";
import { DISTRICTS, districtName, INSTITUTION_TYPE_LABELS, INSTITUTION_TYPES } from "@/lib/constants";
import { getAdminInstitutions } from "@/lib/data/admin";
import { formatMonthYear } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { normalizeForSearch } from "@/lib/text";

export const metadata: Metadata = { title: "Kurumlar" };

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Institutions({ searchParams }: { searchParams: PageProps<"/yonetim/kurumlar">["searchParams"] }) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const ilce = one(sp.ilce);
  const tur = one(sp.tur);
  const durum = one(sp.durum) || "tumu";
  const all = await getAdminInstitutions();
  const nq = normalizeForSearch(q);
  const list = all.filter(
    (i) =>
      (!nq || normalizeForSearch(i.name).includes(nq)) &&
      (!ilce || i.district === ilce) &&
      (!tur || i.type === tur) &&
      (durum === "tumu" || (durum === "aktif") === i.is_active),
  );

  return (
    <div className="flex flex-col gap-5">
      {sp.mesaj === "kaydedildi" && <FormAlert tone="success">Kurum kaydedildi.</FormAlert>}
      <Form action="/yonetim/kurumlar" className="grid gap-3 rounded-3xl bg-card p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <label className="flex flex-col gap-1 font-semibold">
          Ada göre ara
          <input name="q" type="search" defaultValue={q} className={`${inputClass} border-mint`} />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          İlçe
          <select name="ilce" defaultValue={ilce} className={`${inputClass} border-mint`}>
            <option value="">Tüm ilçeler</option>
            {DISTRICTS.map((d) => (
              <option key={d.slug} value={d.slug}>{d.name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Tür
          <select name="tur" defaultValue={tur} className={`${inputClass} border-mint`}>
            <option value="">Tümü</option>
            {INSTITUTION_TYPES.map((t) => (
              <option key={t} value={t}>{INSTITUTION_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Durum
          <select name="durum" defaultValue={durum} className={`${inputClass} border-mint`}>
            <option value="tumu">Tümü</option>
            <option value="aktif">Aktif</option>
            <option value="pasif">Pasif</option>
          </select>
        </label>
        <button type="submit" className="inline-flex min-h-12 items-center justify-center self-end rounded-full bg-forest px-6 font-bold text-white transition hover:bg-forest-hover active:scale-95">
          Filtrele
        </button>
      </Form>

      <p className="font-semibold" role="status">{list.length} kurum</p>
      {list.length === 0 ? (
        <EmptyState message="Filtrelere uygun kurum yok." />
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((i) => (
            <li key={i.id} className={`flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft md:flex-row md:items-center ${i.is_active ? "" : "opacity-80"}`}>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="mr-1 text-lg md:text-xl">{i.name}</h2>
                  <span className="rounded-full bg-mint px-2.5 py-0.5 text-sm font-semibold text-forest">{INSTITUTION_TYPE_LABELS[i.type]}</span>
                  {!i.is_active && <span className="rounded-full bg-blush px-2.5 py-0.5 text-sm font-bold">Pasif</span>}
                  {i.is_active && !i.show_in_directory && (
                    <span className="rounded-full bg-sky px-2.5 py-0.5 text-sm font-bold text-forest">Rehberde gizli</span>
                  )}
                </div>
                <p className="text-sm text-ink-muted">
                  {districtName(i.district)} · {i.phone ? formatPhone(i.phone) : "Telefon yok"} · Son kontrol: {formatMonthYear(i.last_checked_at)}
                </p>
                {(i.website || i.source_url) && (
                  <span className="flex flex-wrap gap-x-4 gap-y-1">
                    {i.website && (
                      <a href={i.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 self-start break-all text-sm font-semibold text-forest underline underline-offset-4">
                        <ExternalLink className="size-4 shrink-0" {...ICON} />
                        Web sitesi<span className="sr-only"> (yeni sekmede açılır)</span>
                      </a>
                    )}
                    {i.source_url && i.source_url !== i.website && (
                      <a href={i.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 self-start break-all text-sm font-semibold text-forest underline underline-offset-4">
                        <ExternalLink className="size-4 shrink-0" {...ICON} />
                        Kaynak<span className="sr-only"> (yeni sekmede açılır)</span>
                      </a>
                    )}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/yonetim/kurumlar/${i.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-forest px-4 font-semibold text-forest transition hover:bg-mint active:scale-95">
                  <Pencil className="size-4" {...ICON} />
                  Düzenle<span className="sr-only">: {i.name}</span>
                </Link>
                <QuickAction
                  action={setInstitutionActiveAction.bind(null, i.id, !i.is_active)}
                  label={i.is_active ? "Pasifleştir" : "Aktifleştir"}
                  pendingLabel="Kaydediliyor…"
                  variant="soft"
                  icon={i.is_active ? <EyeOff className="size-4" {...ICON} /> : <Eye className="size-4" {...ICON} />}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function InstitutionsPage({ searchParams }: PageProps<"/yonetim/kurumlar">) {
  return (
    <>
      <AdminHeading title="Kurumlar">
        <Link href="/yonetim/kurumlar/yeni" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-forest px-5 font-bold text-white transition hover:bg-forest-hover active:scale-95">
          <Plus className="size-5" {...ICON} />
          Yeni kurum
        </Link>
      </AdminHeading>
      <AdminTabs active="kurumlar" />
      <Suspense fallback={<AdminSkeleton />}>
        <Institutions searchParams={searchParams} />
      </Suspense>
    </>
  );
}
