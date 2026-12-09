export function ListingGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 motion-safe:animate-pulse md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }, (_, k) => (
        <div key={k} className="overflow-hidden rounded-3xl bg-card shadow-soft">
          <div className="aspect-[4/3] w-full bg-peach-light" />
          <div className="flex flex-col gap-3 p-4">
            <div className="h-6 w-3/4 rounded-full bg-cream" />
            <div className="flex gap-2">
              <div className="h-6 w-16 rounded-full bg-mint" />
              <div className="h-6 w-24 rounded-full bg-cream" />
            </div>
            <div className="h-4 w-1/2 rounded-full bg-cream" />
          </div>
        </div>
      ))}
    </div>
  );
}
