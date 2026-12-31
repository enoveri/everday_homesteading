import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductGrid } from "@/components/product-grid";
import { departments, searchProducts } from "@/lib/catalogue";
import { liveProducts } from "@/lib/db";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="wrap pt-10">
      <Suspense fallback={<p className="py-20 text-center text-muted">Searching…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  const results = searchProducts(await liveProducts(), query);
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-[-0.04em]">{query ? `“${query}”` : "Search the shop"}</h1>
      <p className="mb-8 mt-1 text-muted" role="status">
        {results.length === 1 ? "1 product" : `${results.length} products`}
      </p>
      {results.length ? (
        <ProductGrid key={query} products={results} />
      ) : (
        <>
          <p className="text-lg">No matches. Check the spelling, or try a department:</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {departments.map((d) => (
              <li key={d.slug}><Link href={`/departments/${d.slug}`} className="inline-flex h-11 items-center rounded-full px-5 font-semibold text-white" style={{ backgroundColor: d.color }}>{d.name}</Link></li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}