export default function Loading() {
  return (
    <div className="wrap pt-4" role="status">
      <span className="sr-only">Loading</span>
      <div className="h-72 animate-pulse rounded-[32px] bg-soft" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-[22px] bg-soft" />
        ))}
      </div>
    </div>
  );
}