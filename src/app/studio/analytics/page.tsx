import type { Metadata } from "next";
import { Analytics } from "@/components/studio/analytics";

export const metadata: Metadata = { title: "Analytics" };

export default function Page() {
  return <Analytics />;
}
