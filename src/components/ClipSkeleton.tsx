export function ClipSkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-[#111117] border border-white/10 rounded-xl overflow-hidden animate-pulse"
        >
          <div className="aspect-video bg-zinc-800/70" />
          <div className="p-4 space-y-2.5">
            <div className="h-4 bg-zinc-800 rounded w-3/4" />
            <div className="h-3 bg-zinc-800/80 rounded w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
