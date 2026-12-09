function CardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-forest/10 bg-white p-5" aria-hidden="true">
      <div className="h-3.5 w-40 rounded-full bg-cream" />
      <div className="h-5 w-4/5 rounded-full bg-mint" />
      <div className="h-3.5 w-3/5 rounded-full bg-cream" />
      <div className="mt-1 flex items-center justify-between border-t border-forest/10 pt-3">
        <div className="h-4 w-28 rounded-full bg-cream" />
        <div className="flex gap-2">
          <div className="size-10 rounded-full bg-mint" />
          <div className="size-10 rounded-full bg-cream" />
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 motion-safe:animate-pulse md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, k) => (
        <CardSkeleton key={k} />
      ))}
    </div>
  );
}

/** Rehber yüklenirken: arama çubuğu, sekmeler ve kompakt kartların iskeleti. */
export function GuideSkeleton() {
  return (
    <div className="flex flex-col">
      <span className="sr-only" role="status">Kurumlar yükleniyor…</span>
      <div className="border-b border-forest/10" aria-hidden="true">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 pb-1 pt-3 motion-safe:animate-pulse">
          <div className="h-28 w-full rounded-[28px] bg-cream md:h-16 md:rounded-full" />
          <div className="flex gap-6 py-3">
            <div className="h-5 w-16 rounded-full bg-mint" />
            <div className="h-5 w-44 rounded-full bg-cream" />
            <div className="h-5 w-48 rounded-full bg-cream" />
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pb-16 pt-6">
        <div className="h-7 w-32 rounded-full bg-cream motion-safe:animate-pulse" aria-hidden="true" />
        <CardGridSkeleton />
      </div>
    </div>
  );
}
