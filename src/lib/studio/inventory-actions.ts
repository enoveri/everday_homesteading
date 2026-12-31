"use server";

import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { getDepartment } from "@/lib/catalogue";
import { MAX_COLOURS } from "@/lib/colours";
import { PRODUCTS_TAG, sql } from "@/lib/db";
import { SESSION_COOKIE, validSession } from "./session";
import type { ProductDraft } from "./store";

type Result = { error?: string };

/** Every action checks the session itself; the page gate alone isn't enough. */
async function database() {
  const signedIn = validSession((await cookies()).get(SESSION_COOKIE)?.value);
  return signedIn ? sql : null;
}
const SIGNED_OUT = { error: "You've been signed out. Sign in again to save changes." };
const FAILED = { error: "That didn't save. Check your connection and try again." };

const whole = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
const MAX = 1_000_000_000;

export async function changeStock(slug: string, change: number): Promise<Result> {
  const db = await database();
  if (!db) return SIGNED_OUT;
  if (typeof slug !== "string" || !whole(change, -100_000, 100_000)) return FAILED;
  try {
    // One statement, so two people adjusting at once can't lose a change.
    await db`
      with before as (select slug, stock from products where slug = ${slug} for update),
      after as (
        update products p set stock = greatest(0, b.stock + ${change}::int), updated_at = now()
        from before b where p.slug = b.slug
        returning p.slug, p.name, p.stock - b.stock as change
      )
      insert into stock_movements (slug, name, change, reason)
      select slug, name, change, 'Adjusted by hand' from after where change <> 0`;
  } catch (error) {
    console.error("changeStock failed", error);
    return FAILED;
  }
  updateTag(PRODUCTS_TAG);
  return {};
}

const PHOTO = /^(https:\/\/cdn\.dummyjson\.com\/product-images\/|data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$)/;

const label = (value: unknown, max: number) => typeof value === "string" && value.trim() !== "" && value.length <= max && !value.includes("/");

/** Colours and sizes: a few named lists of short, different values. */
const goodOptions = (options: unknown) =>
  Array.isArray(options) && options.length <= 4 && new Set(options.map((o) => o?.name)).size === options.length &&
  options.every((o) => label(o?.name, 20) && Array.isArray(o.values) && o.values.length > 0 && o.values.length <= MAX_COLOURS &&
    o.values.every((v: unknown) => label(v, 30)) && new Set(o.values).size === o.values.length);

function problem(d: ProductDraft) {
  const text = [d.name, d.aisle, d.unit, d.description];
  if (text.some((t) => typeof t !== "string") || !d.name.trim() || d.name.length > 90 || d.aisle.length > 40 || d.unit.length > 30 || d.description.length > 600) return "Check the name and description.";
  if (!getDepartment(d.department)) return "Choose a department.";
  if (!whole(d.price, 1, MAX) || !whole(d.cost, 0, MAX)) return "Check the price and cost.";
  if (d.was !== undefined && (!whole(d.was, 1, MAX) || d.was <= d.price)) return "The price before the offer must be higher than the price now.";
  if (!whole(d.stock, 0, 100_000) || !whole(d.reorderAt, 0, 100_000)) return "Check the stock numbers.";
  if (!goodOptions(d.options ?? [])) return "Check the colours. Use up to 12 short names.";
  if (typeof d.hidden !== "boolean") return "Choose whether to show it in the shop.";
  if (!Array.isArray(d.images) || d.images.length > 10 || d.images.some((i) => typeof i !== "string" || i.length > 300_000 || !PHOTO.test(i))) return "That photo can't be used. Try a smaller one.";
  if (!d.hidden && !d.images.length) return "Add a photo before showing this product in the shop.";
  return null;
}

/** stockBefore is the count the form opened with, so only the difference is applied. */
export async function storeProduct(slug: string | null, draft: ProductDraft, stockBefore: number): Promise<Result> {
  const db = await database();
  if (!db) return SIGNED_OUT;
  const error = problem(draft);
  if (error) return { error };
  const d = { ...draft, name: draft.name.trim(), was: draft.was ?? null };
  const images = JSON.stringify(d.images);
  const options = d.options?.length ? JSON.stringify(d.options.map(({ name, values }) => ({ name, values }))) : null;
  try {
    if (slug) {
      if (!whole(stockBefore, 0, 100_000_000)) return FAILED;
      const saved = await db`
        with before as (select slug, stock from products where slug = ${slug} for update),
        after as (
          update products p set
            name = ${d.name}, department = ${d.department}, aisle = ${d.aisle}, unit = ${d.unit}, description = ${d.description},
            price = ${d.price}, was = ${d.was}::int, cost = ${d.cost}, reorder_at = ${d.reorderAt}, hidden = ${d.hidden},
            images = ${images}::jsonb, options = ${options}::jsonb, stock = greatest(0, b.stock + ${d.stock - stockBefore}::int), updated_at = now()
          from before b where p.slug = b.slug
          returning p.slug, p.name, p.stock - b.stock as change
        ),
        logged as (
          insert into stock_movements (slug, name, change, reason)
          select slug, name, change, 'Stock count' from after where change <> 0
        )
        select slug from after`;
      if (!saved.length) return { error: "That product no longer exists." };
    } else {
      const base = d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "product";
      let added = false;
      for (let n = 1; n <= 20 && !added; n++) {
        const candidate = n === 1 ? base : `${base}-${n}`;
        const rows = await db`
          with created as (
            insert into products (slug, name, department, aisle, unit, description, price, was, cost, stock, reorder_at, hidden, images, options)
            values (${candidate}, ${d.name}, ${d.department}, ${d.aisle}, ${d.unit}, ${d.description}, ${d.price}, ${d.was}::int, ${d.cost}, ${d.stock}, ${d.reorderAt}, ${d.hidden}, ${images}::jsonb, ${options}::jsonb)
            on conflict (slug) do nothing
            returning slug
          )
          select slug from created`;
        added = rows.length > 0;
      }
      if (!added) return { error: "Too many products share that name. Try a different one." };
    }
  } catch (cause) {
    console.error("storeProduct failed", cause);
    return FAILED;
  }
  updateTag(PRODUCTS_TAG);
  return {};
}
