"use client";

import { useActionState, useEffect, useRef } from "react";
import { Heart } from "lucide-react";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { markAdoptedAction } from "@/lib/actions/listings";
import { initialFormState } from "@/lib/validation";

/** "Sahiplendirildi olarak işaretle" + onay diyaloğu (<dialog>, tarayıcı confirm() değil). */
export function AdoptButton({ listingId, title }: { listingId: string; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState(markAdoptedAction.bind(null, listingId), initialFormState);

  useEffect(() => {
    if (state.status === "success") dialog.current?.close();
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-peach bg-peach-light px-4 font-semibold text-ink transition hover:bg-peach active:scale-95"
      >
        <Heart className="size-4 text-forest" strokeWidth={2} aria-hidden="true" />
        Sahiplendirildi olarak işaretle
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={`sahiplendir-${listingId}`}
        className="m-auto w-[min(92vw,28rem)] rounded-3xl bg-card p-0 text-ink shadow-soft backdrop:bg-ink/40"
      >
        <form action={action} className="flex flex-col gap-4 p-6">
          <h2 id={`sahiplendir-${listingId}`} className="text-2xl">
            “{title}” yuvasına kavuştu mu?
          </h2>
          <p>
            İlan akıştan kalkar; ilan sayfası “sahiplendirildi” olarak görünmeye devam eder ve iletişim düğmesi gizlenir.
            Bu işlem geri alınamaz.
          </p>
          {state.status === "error" && <FormAlert tone="error">{state.message}</FormAlert>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-full border-2 border-forest px-6 font-semibold text-forest transition hover:bg-mint active:scale-95"
            >
              Vazgeç
            </button>
            <SubmitButton pendingText="İşaretleniyor…">Evet, işaretle</SubmitButton>
          </div>
        </form>
      </dialog>
      {state.status === "success" && (
        <span role="status" className="sr-only">
          {state.message}
        </span>
      )}
    </>
  );
}
