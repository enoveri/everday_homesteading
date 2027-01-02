import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/account-link";
import { OrderList } from "@/components/order-list";
import { currentCustomer, customerOrders } from "@/lib/customer";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="wrap max-w-2xl pt-10">
      <Suspense fallback={<p role="status" className="py-20 text-center text-muted">Opening your account…</p>}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const customer = await currentCustomer();
  if (!customer) redirect("/sign-in");
  const orders = await customerOrders(customer);
  const details = [customer.phone, customer.area, customer.address].filter(Boolean);
  return (
    <>
      <h1 className="break-words text-4xl font-extrabold tracking-[-0.04em]">{customer.name}</h1>
      <p className="mt-1 break-words text-muted">{customer.email}</p>
      <h2 className="mb-3 mt-10 text-2xl font-extrabold tracking-tight">Your orders</h2>
      {orders.length ? <OrderList orders={orders.slice(0, 5)} /> : <p>Nothing yet. <Link href="/departments" className="font-semibold text-brand underline underline-offset-4">Start shopping</Link></p>}
      {orders.length > 5 && <Link href="/orders" className="mt-4 inline-block font-semibold text-brand underline underline-offset-4">See all orders</Link>}
      <h2 className="mb-2 mt-10 text-2xl font-extrabold tracking-tight">Delivery details</h2>
      {details.length > 0 && <address className="whitespace-pre-line break-words not-italic">{details.join("\n")}</address>}
      <p className="mt-2 text-muted">{details.length ? "We fill these in at checkout. They change when you order with different ones." : "We'll remember these from your first order, so you only type them once."}</p>
      <div className="mt-10"><SignOutButton /></div>
    </>
  );
}
