import { neon } from "@neondatabase/serverless";
import { cacheLife, cacheTag } from "next/cache";
import { products as sampleProducts } from "./catalogue";
import type { Movement, StockItem } from "./studio/types";
import type { Product } from "./types";

/** Server only. Null until DATABASE_URL is set; the app then uses sample data. */
export const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;

export const PRODUCTS_TAG = "products";

/** What shoppers see. Cost, stock counts and hidden products never leave the server. */
export async function liveProducts(): Promise<Product[]> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");
  if (!sql) return sampleProducts;
  const rows = await sql`
    select slug, name, department, aisle, unit, description, price, was, rating, ratings, images, options, stock = 0 as "soldOut"
    from products
    where not hidden and jsonb_array_length(images) > 0
    order by position desc`;
  return rows.map((r) => ({ ...r, was: r.was ?? undefined, options: r.options ?? undefined })) as Product[];
}

/** Full records for the studio. Callers must check the session first. */
export async function readInventory(db: NonNullable<typeof sql>) {
  const [stock, movements] = await db.transaction([
    db`
      select slug, name, department, aisle, unit, description, price, was, rating, ratings, images, options, cost, stock, reorder_at as "reorderAt", hidden
      from products
      order by position desc`,
    db`
      select id::text, to_char(created_at at time zone 'Africa/Kampala', 'YYYY-MM-DD') as date, slug, name, change, reason
      from stock_movements
      order by id desc
      limit 10`,
  ]);
  return {
    products: stock.map((r) => ({ ...r, was: r.was ?? undefined, options: r.options ?? undefined })) as StockItem[],
    movements: movements as Movement[],
  };
}
