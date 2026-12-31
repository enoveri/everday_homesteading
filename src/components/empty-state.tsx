import type { LucideIcon } from "lucide-react";
import Link from "next/link";

export function EmptyState({ Icon, title, text, href, cta }: { Icon: LucideIcon; title: string; text: string; href: string; cta: string }) {
  return (
    <div className="wrap flex flex-col items-center py-20 text-center">
      <span className="grid size-28 place-items-center rounded-[32px] bg-brand text-white">
        <Icon className="size-14" strokeWidth={1.6} aria-hidden="true" />
      </span>
      <h1 className="mt-7 text-3xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-sm text-muted">{text}</p>
      <Link href={href} className="mt-6 inline-flex h-12 items-center rounded-full bg-brand px-7 font-bold text-white hover:bg-brand-deep">{cta}</Link>
    </div>
  );
}