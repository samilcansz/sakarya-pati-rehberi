"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { ActionFeedback } from "@/components/admin/action-feedback";
import { initialFormState, type FormState } from "@/lib/validation";

const STYLES = {
  primary: "bg-forest text-white hover:bg-forest-hover",
  outline: "border-2 border-forest text-forest hover:bg-mint",
  soft: "border-2 border-peach bg-peach-light text-ink hover:bg-peach",
} as const;

/** Gerekçe istemeyen tek tık işlem (onayla, örnek ilan aç/kapat, pasifleştir). */
export function QuickAction({
  action,
  label,
  pendingLabel,
  variant = "primary",
  icon,
}: {
  action: () => Promise<FormState>;
  label: string;
  pendingLabel: string;
  variant?: keyof typeof STYLES;
  icon?: React.ReactNode;
}) {
  const [state, dispatch, pending] = useActionState(action, initialFormState);
  return (
    <form action={dispatch} className="flex flex-col gap-2">
      <button
        type="submit"
        disabled={pending}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 font-semibold transition active:scale-95 disabled:cursor-wait disabled:opacity-80 ${STYLES[variant]}`}
      >
        {pending ? <LoaderCircle className="size-4 motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" /> : icon}
        {pending ? pendingLabel : label}
      </button>
      <ActionFeedback state={state} />
    </form>
  );
}
