"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { ActionFeedback } from "@/components/admin/action-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { initialFormState, type FormState } from "@/lib/validation";

/** Gerekçe zorunlu işlem: düğme → diyalog (gerekçe alanı) → onay. */
export function NoteAction({
  action,
  label,
  title,
  description,
  confirmLabel,
  icon,
  danger = false,
  noteLabel = "Gerekçe (kliniğe gösterilir)",
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  icon?: React.ReactNode;
  danger?: boolean;
  noteLabel?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [state, dispatch] = useActionState(action, initialFormState);
  const error = state.fieldErrors?.note;

  useEffect(() => {
    if (state.status === "success") dialog.current?.close();
  }, [state]);

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 px-4 font-semibold transition active:scale-95 ${
          danger ? "border-danger/60 text-danger hover:bg-blush/40" : "border-forest text-forest hover:bg-mint"
        }`}
      >
        {icon}
        {label}
      </button>
      {state.status === "success" && <ActionFeedback state={state} />}

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-baslik`}
        className="m-auto w-[min(92vw,32rem)] rounded-3xl bg-card p-0 text-ink shadow-soft backdrop:bg-ink/40"
      >
        <form action={dispatch} className="flex flex-col gap-4 p-6">
          <h2 id={`${id}-baslik`} className="text-2xl">
            {title}
          </h2>
          <p className="text-ink-muted">{description}</p>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-not`} className="font-bold text-forest">
              {noteLabel}
            </label>
            <textarea
              id={`${id}-not`}
              name="note"
              rows={4}
              maxLength={1000}
              required
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-hata` : undefined}
              className="w-full rounded-3xl border-2 border-mint bg-cream px-4 py-3 aria-[invalid=true]:border-danger"
            />
            {error && (
              <p id={`${id}-hata`} className="px-2 text-sm font-semibold text-danger">
                {error}
              </p>
            )}
          </div>
          {state.status === "error" && state.message && <ActionFeedback state={state} />}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-full border-2 border-forest px-6 font-semibold text-forest transition hover:bg-mint active:scale-95"
            >
              Vazgeç
            </button>
            <SubmitButton pendingText="Kaydediliyor…">{confirmLabel}</SubmitButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
