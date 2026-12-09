"use client";

import { EmptyState } from "@/components/empty-state";

export default function GuideError({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-[calc(var(--nav-offset)+2.5rem)]">
      <EmptyState message="Veterinerler listesi şu anda yüklenemedi. Biraz sonra tekrar dene.">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex min-h-11 items-center rounded-full bg-forest px-5 font-bold text-white transition hover:bg-forest-hover active:scale-95"
        >
          Tekrar dene
        </button>
      </EmptyState>
    </main>
  );
}
