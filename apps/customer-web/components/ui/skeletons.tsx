export function ServiceGridSkeleton() {
  return (
    <div aria-label="Loading services" className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-3xl border border-[#E0E7F1] bg-white">
          <div className="skeleton h-52" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-4 w-24 rounded-full" />
            <div className="skeleton h-7 w-3/4 rounded-lg" />
            <div className="skeleton h-4 w-full rounded-lg" />
            <div className="skeleton h-11 w-32 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
