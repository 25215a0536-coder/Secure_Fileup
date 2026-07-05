export default function LoadingSkeleton() {
  return (
    <div className="grid gap-3">
      {Array.from({ length: 8 }).map((_, idx) => (
        <div
          key={idx}
          className="h-14 rounded-xl border border-slate-800 bg-slate-900/70 animate-pulse"
        />
      ))}
    </div>
  );
}
