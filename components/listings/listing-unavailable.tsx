import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

export function ListingUnavailable() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-12 pt-[calc(var(--nav-offset)+3rem)]">
      <EmptyState message="Bu ilan şu anda yayında değil.">
        <Link
          href="/sahiplendirme"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-forest px-6 font-bold text-white transition hover:bg-forest-hover active:scale-95"
        >
          Diğer ilanlara göz at
          <ArrowRight className="size-5" strokeWidth={2} aria-hidden="true" />
        </Link>
      </EmptyState>
    </main>
  );
}
