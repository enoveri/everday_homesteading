import type { Metadata } from "next";
import { Suspense } from "react";
import { Checkout } from "@/components/checkout";
import { currentCustomer, googleClientId } from "@/lib/customer";
import { liveProducts, shopSettings } from "@/lib/db";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <Suspense fallback={<p role="status" className="wrap py-20 text-center text-muted">Opening checkout…</p>}>
      <Form />
    </Suspense>
  );
}

async function Form() {
  // Someone who can't be looked up can still order as a guest.
  const [products, { areas }, customer] = await Promise.all([liveProducts(), shopSettings(), currentCustomer().catch(() => null)]);
  const details = customer && { name: customer.name, phone: customer.phone, area: customer.area, address: customer.address };
  return <Checkout products={products} areas={areas} details={details} canSignIn={!customer && !!googleClientId()} />;
}
