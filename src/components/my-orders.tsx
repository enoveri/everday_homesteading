"use client";

import { ChevronRight, Package } from "lucide-react";
import Link from "next/link";
import { money } from "@/lib/format";
import { orderNumber } from "@/lib/orders";
import { useShop } from "@/lib/shop-store";
import { EmptyState } from "./empty-state";

export function MyOrders() {
  const { orders } = useShop();
  if (!orders.length) {
    return <EmptyState Icon={Package} title="No orders yet" text="Orders you place on this device show up here, so you can follow them to your door." href="/departments" cta="Start shopping" />;
  }
  return (
    <div className="wrap max-w-2xl pt-10">
      <h1 className="text-4xl font-extrabold tracking-[-0.04em]">Orders</h1>
      <p className="mt-1 text-muted">Placed on this device.</p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {orders.map((o) => (
          <li key={o.token}>
            <Link href={`/orders/${o.token}`} className="flex items-center justify-between gap-4 py-5 hover:text-brand">
              <span className="text-lg font-bold">{orderNumber(o.id)}</span>
              <span className="flex items-center gap-3 font-semibold">{money(o.total)} <ChevronRight className="size-5" aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
