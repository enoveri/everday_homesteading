import type { Metadata } from "next";
import { requirePage } from "@/lib/studio/guard";
import { Finances } from "@/components/studio/finances";

export const metadata: Metadata = { title: "Finances" };

export default async function Page() {
  await requirePage("finances");
  return <Finances />;
}
