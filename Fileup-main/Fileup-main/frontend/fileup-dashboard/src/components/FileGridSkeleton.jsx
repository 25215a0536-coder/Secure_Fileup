export default function FileGridSkeleton({ viewMode = "grid", count = 8 }) {
  if (viewMode === "grid") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-white/[0.04] bg-[#13131b]/60 p-5"
            style={{ animationDelay: `${i * 0.08}s` }}
          >
            <div className="skeleton mb-4 h-12 w-12" />
            <div className="skeleton mb-2 h-4 w-3/4" />
            <div className="skeleton mb-3 h-3 w-1/2" />
            <div className="skeleton h-6 w-20" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 rounded-xl border border-white/[0.04] bg-[#13131b]/40 px-4 py-3"
          style={{ animationDelay: `${i * 0.05}s` }}
        >
          <div className="skeleton h-10 w-10" />
          <div className="flex-1">
            <div className="skeleton mb-1.5 h-4 w-1/3" />
            <div className="skeleton h-3 w-1/5" />
          </div>
          <div className="skeleton h-6 w-16" />
        </div>
      ))}
    </div>
  );
}
