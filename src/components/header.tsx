import { Heart, Package } from "lucide-react";
import Link from "next/link";
import { BasketLink } from "./basket-link";
import { Logo } from "./logo";
import { SearchBox } from "./search-box";

export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur">
      <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-2 py-2.5 md:flex-nowrap">
        <Link href="/" aria-label="Everyday Homesteading home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center font-semibold md:flex">
          <Link href="/departments" className="rounded-full px-3.5 py-2.5 hover:bg-soft">Departments</Link>
          <Link href="/offers" className="rounded-full px-3.5 py-2.5 hover:bg-soft">Offers</Link>
        </nav>
        <div className="order-last w-full md:order-none md:mx-auto md:max-w-md">
          <SearchBox />
        </div>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link href="/saved" aria-label="Saved items" className="hidden size-11 place-items-center rounded-full bg-white shadow-float hover:bg-soft md:grid">
            <Heart className="size-5" />
          </Link>
          <Link href="/orders" aria-label="Orders" className="hidden size-11 place-items-center rounded-full bg-white shadow-float hover:bg-soft lg:grid">
            <Package className="size-5" />
          </Link>
          <BasketLink />
          <Link href="/sign-in" className="grid h-11 place-items-center whitespace-nowrap rounded-full bg-brand px-5 font-bold text-white hover:bg-brand-deep">
            Sign in
          </Link>
        </div>
      </div>
    </header>
  );
}