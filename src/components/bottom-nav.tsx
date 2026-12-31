import { Heart, House, LayoutGrid, ShoppingBasket, Tag } from "lucide-react";
import Link from "next/link";
import { BasketCount } from "./basket-link";

const links = [
  { href: "/", label: "Home", Icon: House },
  { href: "/departments", label: "Shop", Icon: LayoutGrid },
  { href: "/offers", label: "Offers", Icon: Tag },
  { href: "/saved", label: "Saved", Icon: Heart },
  { href: "/basket", label: "Basket", Icon: ShoppingBasket },
];

export function BottomNav() {
  return (
    <nav aria-label="Shortcuts" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {links.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link href={href} className="flex h-16 flex-col items-center justify-center gap-1 text-[13px] font-semibold">
              <span className="relative">
                <Icon className="size-5" aria-hidden="true" />
                {href === "/basket" && <BasketCount />}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}