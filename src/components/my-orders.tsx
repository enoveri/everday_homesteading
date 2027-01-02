"use client";

import { Package } from "lucide-react";
import type { MyOrder } from "@/lib/orders";
import { useShop } from "@/lib/shop-store";
import { EmptyState } from "./empty-state";
import { OrderList } from "./order-list";

/** mine is null for shoppers who aren't signed in. */
export function MyOrders({ mine }: { mine: MyOrder[] | null }) {
  const { orders } = useShop();
  const here = orders.filter((o) => !mine?.some((m) => m.token === o.token));
  if (!here.length && !mine?.length) {
    return <EmptyState Icon={Package} title="No orders yet" text={mine ? "Your orders show up here, so you can follow them to your door." : "Orders you place on this device show up here, so you can follow them to your door."} href="/departments" cta="Start shopping" />;
  }
  return (
    <div className="wrap max-w-2xl pt-10">
      <h1 className="text-4xl font-extrabold tracking-[-0.04em]">Orders</h1>
      {!!mine?.length && <div className="mt-6"><OrderList orders={mine} /></div>}
      {here.length > 0 && (
        <>
          <p className={mine?.length ? "mb-3 mt-10 text-muted" : "mb-6 mt-1 text-muted"}>Placed on this device{mine && " without signing in"}.</p>
          <OrderList orders={here} />
        </>
      )}
    </div>
  );
}
