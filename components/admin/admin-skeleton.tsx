export function AdminSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-4 motion-safe:animate-pulse" aria-hidden="true">
      {Array.from({ length: rows }, (_, k) => (
        <div key={k} className="h-40 rounded-3xl bg-card shadow-soft" />
      ))}
    </div>
  );
}

export function AdminHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl sm:text-3xl">{title}</h2>
      {children}
    </div>
  );
}
