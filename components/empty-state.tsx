import type { ReactNode } from "react";
import { SleepingCat } from "@/components/icons/sleeping-cat";

export function EmptyState({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-card px-6 py-10 text-center shadow-soft">
      <SleepingCat className="h-28 w-auto" />
      <p className="max-w-md text-lg font-semibold text-ink">{message}</p>
      {children && <div className="flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
