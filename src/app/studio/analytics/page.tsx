import type { Metadata } from "next";
import { requirePage } from "@/lib/studio/guard";
import { Analytics } from "@/components/studio/analytics";

export const metadata: Metadata = { title: "Analytics" };

export default async function Page() {
  await requirePage("overview");
  return <Analytics />;
}
