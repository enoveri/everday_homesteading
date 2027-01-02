import { neon } from "@neondatabase/serverless";
import { cacheLife, cacheTag } from "next/cache";
import { products as sampleProducts } from "./catalogue";
import type { LiveOrder, PlacedLine, PlacedOrder } from "./orders";
import { NO_SETTINGS, type ShopSettings } from "./settings";
import { can, type Permission } from "./studio/access";
import type { Movement, StockItem } from "./studio/types";
import type { Product } from "./types";

/** Server only. Null until DATABASE_URL is set; the app then uses sample data. */
export const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;

export const PRODUCTS_TAG = "products";
export const SETTINGS_TAG = "settings";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

/** Records for the studio, limited to what the person may see. Callers must check the session first. */
export async function readInventory(db: NonNullable<typeof sql>, access: Permission[]) {
  const overview = can(access, "overview");
  const seesProducts = overview || can(access, "stock");
  const handlesOrders = can(access, "orders");
  const [stock, movements, orders] = await db.transaction([
    db`
      select slug, name, department, aisle, unit, description, price, was, rating, ratings, images, options, cost, stock, reorder_at as "reorderAt", hidden
      from products
      where ${seesProducts}::boolean
      order by position desc`,
    db`
      select id::text, to_char(created_at at time zone 'Africa/Kampala', 'YYYY-MM-DD') as date, slug, name, change, reason
      from stock_movements
      where ${seesProducts}::boolean
      order by id desc
      limit 10`,
    // Every open order, plus the latest thousand.
    db`
      select id::int, to_char(created_at at time zone 'Africa/Kampala', 'YYYY-MM-DD') as date, to_char(created_at at time zone 'Africa/Kampala', 'HH24:MI') as time,
        name, phone, area, address, note, payment, payment_ref as "paymentRef", paid_at is not null as paid, status, total, delivery, lines
      from orders
      where ${overview || handlesOrders}::boolean and (status in ('New', 'Packing', 'Out for delivery') or id > (select max(id) - 1000 from orders))
      order by id desc`,
  ]);
  return {
    products: stock.map((r) => ({ ...r, was: r.was ?? undefined, options: r.options ?? undefined })) as StockItem[],
    movements: movements as Movement[],
    placed: orders.map((o) => ({ ...o, ...(handlesOrders ? {} : { phone: "", address: "", note: "" }), lines: withoutCost(o.lines) })) as LiveOrder[],
  };
}

const withoutCost = (lines: PlacedLine[]): PlacedLine[] =>
  lines.map(({ slug, name, department, option, qty, price }) => ({ slug, name, department, option, qty, price }));

/** One order for the customer holding its link. Leaves out phone, address and cost. */
export async function readOrder(token: string): Promise<PlacedOrder | null> {
  if (!sql || !UUID.test(token)) return null;
  const [order] = await sql`
    select id::int, to_char(created_at at time zone 'Africa/Kampala', 'YYYY-MM-DD') as date, to_char(created_at at time zone 'Africa/Kampala', 'HH24:MI') as time,
      name, area, payment, payment_ref as "paymentRef", paid_at is not null as paid, status, total, delivery, lines
    from orders where token = ${token}::uuid`;
  return order ? ({ ...order, lines: withoutCost(order.lines) } as PlacedOrder) : null;
}

/** The latest settings, read straight from the database. */
export async function readSettings(db: NonNullable<typeof sql>): Promise<{ version: number; settings: ShopSettings }> {
  const [row] = await db`select version, data from shop_settings order by version desc limit 1`;
  return { version: row?.version ?? 0, settings: { ...NO_SETTINGS, ...row?.data } };
}

/** Settings for shop pages. A failed read only hides them for a while; it never takes the shop down. */
export async function shopSettings(): Promise<ShopSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  if (!sql) {
    cacheLife("hours");
    return NO_SETTINGS;
  }
  try {
    const { settings } = await readSettings(sql);
    cacheLife("hours");
    return settings;
  } catch (error) {
    console.error("shopSettings failed", error);
    cacheLife("minutes");
    return NO_SETTINGS;
  }
}
