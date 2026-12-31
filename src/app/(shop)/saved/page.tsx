import type { Metadata } from "next";
import { SavedView } from "@/components/saved-view";
import { liveProducts } from "@/lib/db";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  return <SavedView products={(await liveProducts()).map((p) => ({ ...p, description: "" }))} />;
}