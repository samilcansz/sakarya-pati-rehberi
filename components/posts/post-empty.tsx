import type { ReactNode } from "react";
import { PawPrint, type LucideIcon } from "lucide-react";

/** İlan akışlarının boş durumu (sahiplendirme, kayıp, iş): sade ikon + metin; çizim yok. */
export function PostEmpty({ message, children, icon: Icon = PawPrint }: { message: string; children?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[24px] border border-dashed border-forest/15 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-mint-soft text-green">
        <Icon className="size-7" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className="max-w-md text-lg font-semibold text-ink">{message}</p>
      {children && <div className="flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
