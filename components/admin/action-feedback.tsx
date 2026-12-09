import type { FormState } from "@/lib/validation";

/** İşlem sonucu (ekran okuyucu da duyar). */
export function ActionFeedback({ state }: { state: FormState }) {
  if (state.status === "idle" || !state.message) return null;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={`rounded-2xl px-3 py-2 text-sm font-semibold ${state.status === "error" ? "bg-blush/50 text-danger" : "bg-mint text-forest"}`}
    >
      {state.message}
    </p>
  );
}
