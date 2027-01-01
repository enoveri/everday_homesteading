import type { Metadata } from "next";
import { Checkout } from "@/components/checkout";
import { liveProducts, shopSettings } from "@/lib/db";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [products, { areas }] = await Promise.all([liveProducts(), shopSettings()]);
  return <Checkout products={products} areas={areas} />;
}
