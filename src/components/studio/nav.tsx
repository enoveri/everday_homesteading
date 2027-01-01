"use client";

import { Boxes, ChartLine, ExternalLink, LayoutDashboard, LogOut, RotateCcw, Settings, ShoppingBag, UsersRound, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { signOut } from "@/lib/studio/actions";
import { useStudio } from "@/lib/studio/live";
import { resetStudio } from "@/lib/studio/store";

const links = [
  { href: "/studio", label: "Overview", Icon: LayoutDashboard },
  { href: "/studio/orders", label: "Orders", Icon: ShoppingBag },
  { href: "/studio/inventory", label: "Inventory", Icon: Boxes },
  { href: "/studio/finances", label: "Finances", Icon: Wallet },
  { href: "/studio/users", label: "Users", Icon: UsersRound },
  { href: "/studio/analytics", label: "Analytics", Icon: ChartLine },
  { href: "/studio/settings", label: "Settings", Icon: Settings },
];

export function StudioNav() {
  const path = usePathname();
  const { orders, placed, live, products } = useStudio();
  const nav = useRef<HTMLElement>(null);
  // On phones the menu scrolls sideways, so bring the current page into view.
  useEffect(() => {
    const current = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (current) nav.current?.scrollTo({ left: current.offsetLeft - 16 });
  }, [path]);
  const badges: Record<string, number> = {
    "/studio/orders": (live ? placed : orders).filter((o) => o.status === "New").length,
    "/studio/inventory": products.filter((p) => !p.hidden && p.stock <= p.reorderAt).length,
  };
  return (
    <aside className="z-30 bg-brand-deep text-white max-lg:sticky max-lg:top-0 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col">
      <div className="flex items-center justify-between px-4 pt-3 lg:p-5">
        <Link href="/studio" aria-label="Studio overview"><Logo light /></Link>
        <div className="flex items-center gap-4 lg:hidden">
          <Link href="/" className="flex h-11 items-center gap-2 font-semibold">
            Shop <ExternalLink className="size-4" aria-hidden="true" />
          </Link>
          <form action={signOut}>
            <button type="submit" aria-label="Sign out" className="grid size-11 place-items-center rounded-full hover:bg-white/10">
              <LogOut className="size-5" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
      <nav ref={nav} aria-label="Studio" className="no-scrollbar relative flex gap-1 overflow-x-auto px-3 py-2 lg:flex-col">
        {links.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className="flex h-11 flex-none items-center gap-3 rounded-xl px-3.5 font-semibold hover:bg-white/10 aria-[current=page]:bg-white aria-[current=page]:text-brand-deep"
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
            {badges[href] > 0 && (
              <span className="ml-auto rounded-full bg-sun px-2 text-[13px] font-bold text-ink tabular-nums">
                {badges[href]}
                <span className="sr-only"> need attention</span>
              </span>
            )}
          </Link>
        ))}
      </nav>
      <Link href="/" className="mx-3 mt-auto hidden h-11 items-center gap-3 rounded-xl px-3.5 font-semibold hover:bg-white/10 lg:flex">
        <ExternalLink className="size-5" aria-hidden="true" />
        View the shop
      </Link>
      <form action={signOut} className="mx-3 mb-4 hidden lg:block">
        <button type="submit" className="flex h-11 w-full items-center gap-3 rounded-xl px-3.5 font-semibold hover:bg-white/10">
          <LogOut className="size-5" aria-hidden="true" />
          Sign out
        </button>
      </form>
    </aside>
  );
}

export function PreviewNote() {
  const { changed, live } = useStudio();
  const [asking, setAsking] = useState(false);
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-sun px-4 py-2 text-ink">
      <p className="min-w-0 flex-1 basis-64">
        {live ? (
          <><b>Products, stock and orders are live.</b> Sales figures, customers and finances are still samples, and changes to them stay in this browser.</>
        ) : (
          <><b>Preview.</b> Records are samples up to 31 Dec 2026. Your changes stay in this browser and don&apos;t reach the shop yet.</>
        )}
      </p>
      {changed && (
        <button
          type="button"
          onBlur={() => setAsking(false)}
          onClick={() => {
            if (asking) resetStudio();
            setAsking(!asking);
          }}
          className="flex h-9 items-center gap-2 font-semibold underline-offset-4 hover:underline"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {asking ? "Press again to discard all changes" : "Undo my changes"}
        </button>
      )}
    </div>
  );
}
