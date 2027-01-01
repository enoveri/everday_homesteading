import type { Metadata } from "next";
import { MyOrders } from "@/components/my-orders";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return <MyOrders />;
}
