import type { ReactNode } from "react";
import { BadgeCheck, Phone, PhoneOff } from "lucide-react";
import { ShareActions } from "@/components/listings/share-actions";
import { whatsappShareHref } from "@/lib/lost";
import { formatPhone, telHref } from "@/lib/phone";
import type { PostClinic } from "@/lib/types";

const ICON = { strokeWidth: 2, "aria-hidden": true } as const;
export const DETAIL_RULE = "border-t border-forest/10";

/** Bilgi tablosu satırı (2 sütunlu tablo; `wide` tam genişlik). */
export function DetailFact({ label, value, wide = false }: { label: string; value: ReactNode; wide?: boolean }) {
  return (
    <div className={`flex flex-col gap-0.5 ${wide ? "col-span-2" : ""}`}>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="whitespace-pre-line font-semibold text-ink">{value}</dd>
    </div>
  );
}

type ContactInput = { closed: boolean; isSample: boolean; phone: string | null; clinic: PostClinic | null };

/**
 * Aranabilecek numara ya da null. Klinik ilanında kliniğin kurumsal numarası; örnek ve kapanmış ilanda
 * arama yok (CLAUDE.md 5A, 5B, 5C).
 */
export function callableNumber({ closed, isSample, phone, clinic }: ContactInput): string | null {
  if (closed) return null;
  if (clinic) return clinic.phone;
  return isSample ? null : phone;
}

/**
 * İlan detayındaki iletişim kutusu: (klinikse "Onaylı klinik" + ad) telefon, büyük "Ara" (mobilde alttaki
 * sabit çubukta), "WhatsApp'ta paylaş" + "Bağlantıyı kopyala". Kapanmış ilanda telefon ve düğmeler gizlenir.
 */
export function ContactPanel({
  heading,
  closedText,
  shareTitle,
  url,
  footnote,
  ...input
}: ContactInput & { heading: string; closedText: string; shareTitle: string; url: string; footnote?: ReactNode }) {
  const number = callableNumber(input);
  const { closed, isSample, clinic } = input;

  return (
    <aside aria-labelledby="iletisim-baslik" className={`flex flex-col gap-4 pt-6 ${DETAIL_RULE}`}>
      <h2 id="iletisim-baslik" className="text-xl tracking-tight">
        {heading}
      </h2>
      {clinic && (
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-soft text-forest">
            <BadgeCheck className="size-5" {...ICON} />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="text-sm font-semibold text-green-hover">Onaylı klinik</span>
            <span className="font-semibold leading-snug text-forest">{clinic.name}</span>
          </div>
        </div>
      )}

      {closed ? (
        <p className="text-ink-muted">{closedText}</p>
      ) : number ? (
        <>
          <p className="text-lg font-semibold tabular-nums text-ink">
            {clinic?.phone_label === "belediye_hatti" && (
              <span className="block text-sm font-normal text-ink-muted">Belediye iletişim hattı</span>
            )}
            {formatPhone(number)}
          </p>
          <a
            href={telHref(number)}
            className="hidden min-h-14 w-full items-center justify-center gap-2 rounded-full bg-green px-6 font-display text-[19px] font-bold text-white transition hover:bg-green-hover active:scale-95 md:flex"
          >
            <Phone className="size-5" {...ICON} />
            Ara
          </a>
        </>
      ) : isSample && !clinic ? (
        <>
          <p className="font-semibold text-ink-muted">Örnek ilan — arama kapalı</p>
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="flex min-h-14 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-ink-muted/10 px-6 font-semibold text-ink-muted"
          >
            <PhoneOff className="size-5" {...ICON} />
            Ara
          </button>
        </>
      ) : (
        <p className="text-ink-muted">Telefon bilgisi bulunamadı</p>
      )}

      {!closed && <ShareActions whatsappHref={whatsappShareHref(shareTitle, url)} url={url} />}
      {footnote && <p className="text-sm text-ink-muted">{footnote}</p>}
    </aside>
  );
}

/** Mobil: "Ara" ekranın altında sabit çubukta (güvenli alan dahil). Sayfa içeriğine `pb-32` bırakılmalı. */
export function MobileCallBar({ number, label = "Ara" }: { number: string; label?: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-forest/10 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md md:hidden">
      <a
        href={telHref(number)}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-green px-6 font-display text-[19px] font-bold text-white active:scale-95"
      >
        <Phone className="size-5" {...ICON} />
        {label}
      </a>
    </div>
  );
}

/** İlan detayı iskeleti (iki sütun: 4:5 fotoğraf + bilgi sütunu). */
export function PostDetailSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-[calc(var(--nav-offset)+4rem)]" aria-busy="true">
      <span className="sr-only" role="status">
        İlan yükleniyor…
      </span>
      <div className="grid gap-8 motion-safe:animate-pulse md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12" aria-hidden="true">
        <div className="aspect-[4/5] w-full rounded-[24px] bg-mint-soft" />
        <div className="flex flex-col gap-4">
          <div className="h-7 w-24 rounded-full bg-cream" />
          <div className="h-12 w-3/5 rounded-full bg-cream" />
          <div className="h-5 w-4/5 rounded-full bg-cream" />
          <div className="mt-4 grid grid-cols-2 gap-4">
            {Array.from({ length: 4 }, (_, k) => (
              <div key={k} className="h-10 rounded-xl bg-cream" />
            ))}
          </div>
          <div className="mt-4 h-40 rounded-2xl bg-cream" />
        </div>
      </div>
    </main>
  );
}
