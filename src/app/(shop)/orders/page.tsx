import { Package } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return <EmptyState Icon={Package} title="Track every order here" text="Sign in to see what's being packed, what's on the way and what you bought before." href="/sign-in" cta="Sign in" />;
}