import Link from "next/link";
import { ArrowRight } from "lucide-react";

const STEPS: { title: string; body: React.ReactNode }[] = [
  {
    title: "Yakındaki veteriner kliniklerini ve belediye bakımevini ara",
    body: (
      <>
        Bulunan hayvanlar çoğu zaman en yakın veteriner kliniğine veya belediyenin bakımevine götürülür. Kaybettiğin
        ilçedeki ve çevre ilçelerdeki kurumları arayıp hayvanının tarifini ver.
      </>
    ),
  },
  {
    title: "Mikroçip kaydı varsa kontrol ettir",
    body: (
      <>
        Hayvanının mikroçipi varsa, çip kaydındaki iletişim bilgilerinin güncel olup olmadığını veteriner kliniğine
        sorarak kontrol ettir. Böylece hayvanın bulunup çipi okutulduğunda sana ulaşılabilir.
      </>
    ),
  },
  {
    title: "Çevreye ilan as",
    body: (
      <>
        Güncel bir fotoğraf, belirgin özellikler, kaybolduğu yer ve tarih ile kısa bir ilan hazırla. Mahalledeki esnafa,
        veteriner kliniklerine ve izin verilen ilan panolarına as; komşularına da haber ver.
      </>
    ),
  },
];

/** "Kaybettiysen ne yapmalısın?": numaralı 3 satır, kutusuz, ince çizgili (akışın altında). */
export function LostSteps() {
  return (
    <section aria-labelledby="kaybettiysen" className="mt-16 border-t border-forest/10 pt-12">
      <h2 id="kaybettiysen" className="text-2xl tracking-tight sm:text-3xl">
        Kaybettiysen ne yapmalısın?
      </h2>
      <ol className="mt-6 divide-y divide-forest/10 border-y border-forest/10">
        {STEPS.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[2.5rem_1fr] gap-x-4 py-5 sm:grid-cols-[3.5rem_1fr]">
            <span className="font-display text-2xl font-semibold tabular-nums text-forest/30 sm:text-3xl" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="flex flex-col gap-1.5">
              <h3 className="text-lg leading-snug tracking-tight">
                <span className="sr-only">{i + 1}. adım: </span>
                {s.title}
              </h3>
              <p className="max-w-[65ch] text-ink-muted">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link
        href="/rehber"
        className="group mt-5 inline-flex min-h-11 items-center gap-1.5 font-semibold text-forest underline decoration-green decoration-2 underline-offset-4"
      >
        Veterinerler sayfasından ilçendeki klinikleri bul
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2} aria-hidden="true" />
      </Link>
    </section>
  );
}
