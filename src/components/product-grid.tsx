"use client";

import { useState } from "react";
import { getDepartment } from "@/lib/catalogue";
import type { Product } from "@/lib/types";
import { ProductCard } from "./product-card";

const SORTS = {
  popular: { label: "Most popular", by: (a: Product, b: Product) => b.ratings - a.ratings },
  low: { label: "Price: low to high", by: (a: Product, b: Product) => a.price - b.price },
  high: { label: "Price: high to low", by: (a: Product, b: Product) => b.price - a.price },
  rated: { label: "Top rated", by: (a: Product, b: Product) => b.rating - a.rating },
};

const chip = "h-11 flex-none rounded-full px-5 font-semibold shadow-float aria-pressed:bg-ink aria-pressed:text-white";

/** Product grid with group, offer and sort controls. */
export function ProductGrid({ products }: { products: Product[] }) {
  const [group, setGroup] = useState("");
  const [offers, setOffers] = useState(false);
  const [sort, setSort] = useState<keyof typeof SORTS>("popular");

  // Mixed lists filter by department, a single department by its aisles.
  const mixed = products.some((p) => p.department !== products[0].department);
  const groupOf = (p: Product) =>
    mixed ? (getDepartment(p.department)?.name ?? "") : p.aisle;
  const groups = [...new Set(products.map(groupOf))];
  const hasOffers = products.some((p) => p.was) && products.some((p) => !p.was);
  const shown = products
    .filter((p) => (!group || groupOf(p) === group) && (!offers || p.was))
    .sort(SORTS[sort].by);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-2">
        <div className="no-scrollbar -mx-4 flex max-w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 py-3 md:flex-wrap">
        {groups.length > 1 && (
          <>
            <button type="button" aria-pressed={!group} onClick={() => setGroup("")} className={`${chip} bg-white`}>All</button>
            {groups.map((g) => (
              <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={`${chip} bg-white`}>{g}</button>
            ))}
          </>
        )}
        {hasOffers && (
          <button type="button" aria-pressed={offers} onClick={() => setOffers(!offers)} className={`${chip} bg-white text-offer`}>On offer</button>
        )}
        </div>
        <label className="flex h-11 items-center gap-2 sm:ml-auto">
          <span className="text-muted">Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className="h-11 rounded-full bg-white px-4 text-base font-semibold shadow-float">
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>
      {shown.length ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {shown.map((p) => <ProductCard key={p.slug} product={p} />)}
        </div>
      ) : (
        <p className="py-16 text-center text-lg text-muted">Nothing here is on offer right now.</p>
      )}
    </div>
  );
}