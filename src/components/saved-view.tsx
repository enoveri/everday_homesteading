"use client";

import { Heart } from "lucide-react";
import { useShop } from "@/lib/shop-store";
import type { Product } from "@/lib/types";
import { EmptyState } from "./empty-state";
import { ProductCard } from "./product-card";

export function SavedView({ products }: { products: Product[] }) {
  const items = useShop().saved.flatMap((slug) => products.find((p) => p.slug === slug) ?? []);
  if (!items.length) {
    return <EmptyState Icon={Heart} title="Nothing saved yet" text="Tap the heart on any product to keep it here for later." href="/departments" cta="Browse departments" />;
  }
  return (
    <div className="wrap pt-8">
      <h1 className="mb-6 text-4xl font-extrabold tracking-[-0.04em]">Saved</h1>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
        {items.map((p) => <ProductCard key={p.slug} product={p} />)}
      </div>
    </div>
  );
}