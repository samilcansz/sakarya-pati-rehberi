import { ShieldAlert, ShieldCheck } from "lucide-react";

/** Kalıcı güvenlik notu (iş ilanı akışında, detayında ve formunda). */
export function SafetyNote({ className = "" }: { className?: string }) {
  return (
    <aside
      aria-label="Güvenlik notu"
      className={`flex gap-3 rounded-3xl border-2 border-sun bg-[#FEF9C3] px-5 py-4 text-ink ${className}`}
    >
      <ShieldAlert className="mt-0.5 size-6 shrink-0 text-forest" strokeWidth={2} aria-hidden="true" />
      <p className="font-semibold">
        Sakarya Pati Rehberi ilan verenlerin kimliğini doğrulamaz. Görüşmeden önce tanışın, referans isteyin, ödemeyi
        hizmetten sonra yapın, evinizin anahtarını tanımadığınız kişiye vermeyin.
      </p>
    </aside>
  );
}

/** Akışta liste üstündeki ince güvenlik şeridi (turuncu sol çizgi, açık zemin). */
export function SafetyStrip({ className = "" }: { className?: string }) {
  return (
    <aside
      aria-label="Güvenlik notu"
      className={`flex items-start gap-2.5 rounded-r-xl border-l-[3px] border-peach bg-peach-light/60 px-4 py-2.5 text-[15px] text-ink ${className}`}
    >
      <ShieldAlert className="mt-0.5 size-[18px] shrink-0 text-peach-hover" strokeWidth={2} aria-hidden="true" />
      <p>
        Sakarya Pati Rehberi ilan verenlerin kimliğini doğrulamaz. Önce tanışın, referans isteyin, ödemeyi hizmetten
        sonra yapın.
      </p>
    </aside>
  );
}

const SAFETY_TIPS = [
  "Sakarya Pati Rehberi ilan verenlerin kimliğini doğrulamaz.",
  "Görüşmeden önce tanışın; mümkünse ilk görüşmeyi kalabalık bir yerde yapın.",
  "Referans isteyin.",
  "Ödemeyi hizmetten sonra yapın.",
  "Evinizin anahtarını tanımadığınız kişiye vermeyin.",
];

/** İş ilanı detayında madde madde güvenlik notları. */
export function SafetyList({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="guvenlik" className={className}>
      <h2 id="guvenlik" className="mb-3 text-xl tracking-tight">
        Güvenlik notları
      </h2>
      <ul className="flex flex-col gap-2">
        {SAFETY_TIPS.map((tip) => (
          <li key={tip} className="flex items-start gap-2.5 text-ink">
            <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-green-hover" strokeWidth={2} aria-hidden="true" />
            {tip}
          </li>
        ))}
      </ul>
    </section>
  );
}
