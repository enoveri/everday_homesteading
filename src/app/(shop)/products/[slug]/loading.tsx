export default function Loading() {
  return (
    <div className="wrap grid gap-8 pt-6 md:grid-cols-2 md:gap-14" role="status">
      <span className="sr-only">Loading</span>
      <div className="aspect-square animate-pulse rounded-[32px] bg-soft" />
      <div className="space-y-4 md:py-16">
        <div className="h-10 w-3/4 animate-pulse rounded-full bg-soft" />
        <div className="h-8 w-1/3 animate-pulse rounded-full bg-soft" />
        <div className="h-14 animate-pulse rounded-full bg-soft" />
      </div>
    </div>
  );
}