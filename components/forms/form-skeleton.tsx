export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="flex flex-col gap-4 motion-safe:animate-pulse" aria-hidden="true">
      {Array.from({ length: fields }, (_, k) => (
        <div key={k} className="flex flex-col gap-2">
          <div className="h-5 w-24 rounded-full bg-cream" />
          <div className="h-12 w-full rounded-full bg-cream" />
        </div>
      ))}
      <div className="h-12 w-full rounded-full bg-mint" />
    </div>
  );
}
