import type { Metadata } from "next";
import { requirePage } from "@/lib/studio/guard";
import { LiveOrders } from "@/components/studio/live-orders";
import { Orders } from "@/components/studio/orders";
import { sql } from "@/lib/db";

export const metadata: Metadata = { title: "Orders" };

export default async function Page() {
  await requirePage("orders");
  return sql ? <LiveOrders /> : <Orders />;
}
