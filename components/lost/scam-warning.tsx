import { ShieldAlert } from "lucide-react";

/** Kalıcı dolandırıcılık uyarısı: ince şerit (turuncu sol çizgi, açık zemin). Akışta, detayda ve formda. */
export function ScamWarning({ className = "" }: { className?: string }) {
  return (
    <aside
      aria-label="Güvenlik uyarısı"
      className={`flex items-start gap-2.5 rounded-r-xl border-l-[3px] border-peach bg-peach-light/60 px-4 py-2.5 text-[15px] text-ink ${className}`}
    >
      <ShieldAlert className="mt-0.5 size-[18px] shrink-0 text-peach-hover" strokeWidth={2} aria-hidden="true" />
      <p>Hayvanını bulduğunu söyleyip önceden para isteyenlere dikkat et. Ödeme yapmadan önce hayvanı gör.</p>
    </aside>
  );
}
