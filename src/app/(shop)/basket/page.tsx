import type { Metadata } from "next";
import { BasketView } from "@/components/basket-view";
import { liveProducts } from "@/lib/db";

export const metadata: Metadata = { title: "Basket" };

export default async function BasketPage() {
  return <BasketView products={(await liveProducts()).map((p) => ({ ...p, description: "" }))} />;
}