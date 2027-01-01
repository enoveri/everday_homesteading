import type { Metadata } from "next";
import { requirePage } from "@/lib/studio/guard";
import { Inventory } from "@/components/studio/inventory";

export const metadata: Metadata = { title: "Inventory" };

export default async function Page() {
  await requirePage("stock");
  return <Inventory />;
}
