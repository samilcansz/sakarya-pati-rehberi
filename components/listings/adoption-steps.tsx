import { ChevronRight } from "lucide-react";

const STEPS = ["İlanı incele", "Klinikle görüş", "Yeni dostunu evine götür"];

/** "Sahiplenme nasıl olur?" şeridi: ince, kutusuz, tek satır (mobilde alt alta). */
export function AdoptionSteps() {
  return (
    <section aria-labelledby="sahiplenme-nasil" className="mb-8 flex flex-col gap-2">
      <h2 id="sahiplenme-nasil" className="sr-only">
        Sahiplenme nasıl olur?
      </h2>
      <ol className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
        {STEPS.map((step, i) => (
          <li key={step} className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-green text-xs font-bold text-white" aria-hidden="true">
              {i + 1}
            </span>
            {step}
            {i < STEPS.length - 1 && (
              <ChevronRight className="hidden size-4 text-ink-muted/60 sm:block" strokeWidth={2} aria-hidden="true" />
            )}
          </li>
        ))}
      </ol>
      <p className="text-sm text-ink-muted">Sahiplendirme ücretsizdir; görüşme ve teslim klinikte yapılır.</p>
    </section>
  );
}
