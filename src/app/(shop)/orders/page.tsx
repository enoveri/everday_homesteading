import type { Metadata } from "next";
import { Suspense } from "react";
import { MyOrders } from "@/components/my-orders";
import { currentCustomer, customerOrders } from "@/lib/customer";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <Suspense fallback={<p role="status" className="wrap py-20 text-center text-muted">Opening your orders…</p>}>
      <Orders />
    </Suspense>
  );
}

async function Orders() {
  const customer = await currentCustomer();
  return <MyOrders mine={customer && (await customerOrders(customer))} />;
}
