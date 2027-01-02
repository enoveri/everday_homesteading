"use client";

import { createContext, useContext, useOptimistic, useState, useTransition } from "react";
import type { LiveOrder } from "@/lib/orders";
import { defaultAccess, type Permission } from "./access";
import { changeStock, storeProduct } from "./inventory-actions";
import { adjustStock, saveProduct, useSample, type ProductDraft, type StudioData } from "./store";
import type { Movement, StockItem } from "./types";

type Inventory = { products: StockItem[]; movements: Movement[]; placed: LiveOrder[]; access: Permission[] };
const Live = createContext<Inventory | null>(null);

export const LiveInventory = ({ value, children }: { value: Inventory | null; children: React.ReactNode }) => (
  <Live value={value}>{children}</Live>
);

/** Products, stock and placed orders come from Neon when it is connected; the rest is still sample data. */
export function useStudio(): StudioData & { live: boolean; placed: LiveOrder[]; access: Permission[] } {
  const sample = useSample();
  const live = useContext(Live);
  return live ? { ...sample, ...live, live: true } : { ...sample, placed: [], access: defaultAccess("CEO"), live: false };
}

/** Stock and product changes, saved to Neon or, without it, to this browser. */
export function useInventory() {
  const { products, live } = useStudio();
  const [, start] = useTransition();
  const [error, setError] = useState("");
  const [shown, bump] = useOptimistic(products, (list, move: { slug: string; change: number }) =>
    list.map((p) => (p.slug === move.slug ? { ...p, stock: Math.max(0, p.stock + move.change) } : p)),
  );

  function adjust(slug: string, change: number) {
    if (!live) return adjustStock(slug, change, "Adjusted by hand");
    start(async () => {
      bump({ slug, change });
      const result = await changeStock(slug, change).catch(() => ({ error: "That didn't save. Check your connection and try again." }));
      setError(result.error ?? "");
    });
  }

  /** Resolves to an error message, or an empty string once saved. */
  async function save(product: StockItem | null, draft: ProductDraft) {
    if (!live) {
      saveProduct(product?.slug ?? null, draft);
      return "";
    }
    const result = await storeProduct(product?.slug ?? null, draft, product?.stock ?? 0).catch(() => ({ error: "That didn't save. Check your connection and try again." }));
    return result.error ?? "";
  }

  return { products: shown, error, adjust, save };
}
