"use client";

import { useActionState, useEffect, useRef } from "react";
import { Heart } from "lucide-react";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { resolveLostPostAction } from "@/lib/actions/lost-pets";
import { LOST_RESOLVED_LABELS, type LostKind } from "@/lib/constants";
import { initialFormState } from "@/lib/validation";

/** "Kavuştu" / "Sahibi bulundu" olarak işaretle + onay diyaloğu (<dialog>, tarayıcı confirm() değil). */
export function ResolveButton({ postId, kind, title }: { postId: string; kind: LostKind; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState(resolveLostPostAction.bind(null, postId), initialFormState);
  const label = LOST_RESOLVED_LABELS[kind];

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
        <Heart className="size-4 text-forest" strokeWidth={2} aria-hidden="true" />“{label}” olarak işaretle
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={`kapat-${postId}`}
        className="m-auto w-[min(92vw,28rem)] rounded-3xl bg-card p-0 text-ink shadow-soft backdrop:bg-ink/40"
      >
        <form action={action} className="flex flex-col gap-4 p-6">
          <h2 id={`kapat-${postId}`} className="text-2xl">
            {kind === "kayip" ? `“${title}” evine kavuştu mu?` : `“${title}” sahibine kavuştu mu?`}
          </h2>
          <p>
            İlan akıştan kalkar; ilan sayfası “{label}” olarak görünmeye devam eder. Telefon numaran ilandan silinir. Bu işlem
            geri alınamaz.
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
