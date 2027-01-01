import type { Metadata } from "next";
import { requirePage } from "@/lib/studio/guard";
import { Overview } from "@/components/studio/overview";

export const metadata: Metadata = { title: "Overview" };

export default async function Page() {
  await requirePage("overview");
  return <Overview />;
}
