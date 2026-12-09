/** İlan akışı iskeleti: filtre çubuğu + kart ızgarası (4:5 fotoğraflı) ya da yatay kart satırları. */
export function FeedSkeleton({ variant = "grid" }: { variant?: "grid" | "rows" }) {
  return (
    <div className="flex flex-col">
      <span className="sr-only" role="status">
        İlanlar yükleniyor…
      </span>
      <div className="border-b border-forest/10" aria-hidden="true">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 pb-1 pt-3 motion-safe:animate-pulse">
          <div className="h-28 w-full rounded-[28px] bg-cream md:h-16 md:rounded-full" />
          <div className="flex gap-6 py-3">
            {[16, 14, 16].map((w, k) => (
              <div key={k} className="h-5 rounded-full bg-cream" style={{ width: `${w * 4}px` }} />
            ))}
          </div>
        </div>
      </div>
      {variant === "grid" ? (
        <div
          className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-x-6 gap-y-10 px-4 pb-16 pt-24 motion-safe:animate-pulse md:grid-cols-2 lg:grid-cols-3"
          aria-hidden="true"
        >
          {Array.from({ length: 6 }, (_, k) => (
            <div key={k} className="flex flex-col gap-3">
              <div className="aspect-[4/5] rounded-[24px] bg-mint-soft" />
              <div className="h-4 w-3/4 rounded-full bg-cream" />
              <div className="h-3.5 w-1/2 rounded-full bg-cream" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-5 px-4 pb-16 pt-20 motion-safe:animate-pulse md:grid-cols-2" aria-hidden="true">
          {Array.from({ length: 4 }, (_, k) => (
            <div key={k} className="flex gap-5 rounded-[24px] border border-forest/10 p-3">
              <div className="aspect-square w-28 shrink-0 rounded-[18px] bg-mint-soft sm:w-40" />
              <div className="flex flex-1 flex-col gap-3 py-2">
                <div className="h-3.5 w-1/2 rounded-full bg-cream" />
                <div className="h-5 w-4/5 rounded-full bg-cream" />
                <div className="h-3.5 w-2/3 rounded-full bg-cream" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
