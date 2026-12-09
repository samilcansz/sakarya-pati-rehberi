import { CircleAlert, CircleCheck } from "lucide-react";

export function FormAlert({ tone, children }: { tone: "error" | "success" | "info"; children: React.ReactNode }) {
  const styles = {
    error: "bg-blush/50 text-danger",
    success: "bg-mint text-forest",
    info: "bg-peach-light text-ink",
  }[tone];
  const Icon = tone === "error" ? CircleAlert : CircleCheck;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex gap-2 rounded-2xl px-4 py-3 font-semibold ${styles}`}>
      <Icon className="mt-0.5 size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
