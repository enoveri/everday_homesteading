import type { Metadata } from "next";
import { Finances } from "@/components/studio/finances";

export const metadata: Metadata = { title: "Finances" };

export default function Page() {
  return <Finances />;
}
