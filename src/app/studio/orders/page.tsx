import type { Metadata } from "next";
import { LiveOrders } from "@/components/studio/live-orders";
import { Orders } from "@/components/studio/orders";
import { sql } from "@/lib/db";

export const metadata: Metadata = { title: "Orders" };

export default function Page() {
  return sql ? <LiveOrders /> : <Orders />;
}
