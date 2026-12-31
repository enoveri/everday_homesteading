import { swatch } from "@/lib/colours";

/** Round colour sample. Always shown with, or labelled by, the colour's name. */
export function Swatch({ name, className = "size-4" }: { name: string; className?: string }) {
  const background = swatch(name);
  return background && <span aria-hidden="true" className={`inline-block flex-none rounded-full ring-1 ring-ink/25 ${className}`} style={{ background }} />;
}
