import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ShopShell } from "@/components/shop-shell";

export default function NotFound() {
  return (
    <ShopShell>
      <EmptyState Icon={SearchX} title="That shelf is empty" text="The page you were after has moved or never existed." href="/" cta="Back to the shop" />
    </ShopShell>
  );
}