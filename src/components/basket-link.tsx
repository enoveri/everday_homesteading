"use client";

import { ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { useShop } from "@/lib/shop-store";

export function BasketCount() {
  const total = useShop().basket.reduce((sum, line) => sum + line.qty, 0);
  if (!total) return null;
  return (
    <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-offer px-1 text-xs font-bold text-white tabular-nums">
      {total}
      <span className="sr-only"> items</span>
    </span>
  );
}

export function BasketLink() {
  return (
    <Link href="/basket" className="relative hidden size-11 place-items-center rounded-full bg-white shadow-float hover:bg-soft md:grid">
      <ShoppingBasket className="size-5" aria-hidden="true" />
      <span className="sr-only">Basket</span>
      <BasketCount />
    </Link>
  );
}