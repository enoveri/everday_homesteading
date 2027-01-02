"use server";

import { createHmac, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { refresh, updateTag } from "next/cache";
import { after } from "next/server";
import { currentCustomer } from "./customer";
import { PRODUCTS_TAG, SETTINGS_TAG, UUID, readSettings, sql } from "./db";
import { PAY_METHODS, ugandanMobile, type CheckoutInput } from "./orders";
import { feeFor } from "./settings";
import { siteOrigin } from "./studio/guard";
import { announceOrder } from "./studio/notify";
import type { ProductOption } from "./types";

type Placed = { token: string; id: number; inAccount: boolean; error?: undefined } | { error: string };

const FAILED = { error: "Your order didn't go through. Check your connection and try again." };
const PER_PHONE = 5;
// Many phones share one address on mobile networks, so this one is generous.
const PER_ADDRESS = 30;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function fits(options: ProductOption[] | null, option: string) {
  if (!options?.length) return option === "";
  const picked = option.split(" / ");
  return picked.length === options.length && options.every((o, i) => o.values.includes(picked[i]));
}

export async function placeOrder(input: CheckoutInput): Promise<Placed> {
  if (!sql) return { error: "Checkout isn't switched on yet." };
  const name = text(input?.name, 80);
  const area = text(input?.area, 60);
  const address = text(input?.address, 300);
  const note = text(input?.note, 300);
  const phone = ugandanMobile(text(input?.phone, 30));
  if (name.length < 2) return { error: "Enter your name." };
  if (!phone) return { error: "Enter a Ugandan mobile number, such as 0772 123 456." };
  if (area.length < 2 || address.length < 4) return { error: "Tell us where to deliver: your area and some directions." };
  if (!PAY_METHODS.includes(input.payment)) return { error: "Choose how you'd like to pay." };
  const lines = input.lines;
  if (!UUID.test(String(input.requestId)) || !Array.isArray(lines) || !lines.length || lines.length > 50) return FAILED;
  if (lines.some((l) => typeof l?.slug !== "string" || typeof l.option !== "string" || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > 99)) return FAILED;

  try {
    const [earlier] = await sql`select id::int, token, customer_id is not null as "inAccount" from orders where request_id = ${input.requestId}::uuid`;
    if (earlier) return { id: earlier.id, token: earlier.token, inAccount: earlier.inAccount };
    const customer = await currentCustomer();

    const address_ = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "";
    // Only a keyed fingerprint is stored, never the address itself.
    const source = createHmac("sha256", process.env.DATABASE_URL!).update(address_).digest("hex").slice(0, 32);
    const [recent] = await sql`
      select count(*) filter (where phone = ${phone})::int as phone, count(*) filter (where source = ${source})::int as source
      from orders where created_at > now() - interval '1 hour'`;
    if (recent.phone >= PER_PHONE || recent.source >= PER_ADDRESS) return { error: "That's a lot of orders in one hour. Please wait a little and try again." };

    // Prices and costs come from the database, never from the browser.
    const slugs = [...new Set(lines.map((l) => l.slug))];
    const rows = await sql`select slug, name, department, price, cost, stock, options from products where slug = any(${slugs}) and not hidden`;
    const found = new Map(rows.map((r) => [r.slug as string, r]));
    for (const line of lines) {
      const product = found.get(line.slug);
      if (!product) return { error: "Something in your basket is no longer sold. Go back to your basket and remove it." };
      if (!fits(product.options, line.option)) return { error: `The choices for ${product.name} have changed. Remove it from your basket and add it again.` };
      const wanted = lines.reduce((n, l) => (l.slug === line.slug ? n + l.qty : n), 0);
      if (product.stock < wanted) return { error: product.stock ? `We don't have that many left of ${product.name}. Lower the quantity and try again.` : `${product.name} has just sold out. Remove it to continue.` };
    }
    const full = lines.map(({ slug, option, qty }) => {
      const { name, department, price, cost } = found.get(slug)!;
      return { slug, name, department, option, qty, price, cost };
    });
    const total = full.reduce((sum, l) => sum + l.price * l.qty, 0);
    if (total > 2_000_000_000) return FAILED;
    if (total !== input.total) {
      updateTag(PRODUCTS_TAG);
      return { error: "A price has changed since you opened this page. Check the new total, then place your order." };
    }

    const delivery = feeFor((await readSettings(sql)).settings.areas, area);
    if (delivery !== input.delivery) {
      updateTag(SETTINGS_TAG);
      return { error: "The delivery fee has changed since you opened this page. Check the new total, then place your order." };
    }

    // One statement: either the order is saved and all its stock taken, or nothing happens.
    const json = JSON.stringify(full);
    const [placed] = await sql`
      with wanted as (
        select slug, sum(qty)::int as qty, min(price) as price
        from jsonb_to_recordset(${json}::jsonb) as w(slug text, qty int, price int) group by slug
      ),
      locked as (
        select p.slug, p.stock, p.price, w.qty, w.price as asked
        from products p join wanted w on w.slug = p.slug
        where not p.hidden order by p.slug for update of p
      ),
      placed as (
        insert into orders (token, request_id, source, name, phone, area, address, note, payment, total, delivery, lines, customer_id)
        select ${randomUUID()}::uuid, ${input.requestId}::uuid, ${source}::text, ${name}::text, ${phone}::text, ${area}::text, ${address}::text, ${note}::text, ${input.payment}::text, ${total}::int, ${delivery}::int, ${json}::jsonb, ${customer?.id ?? null}::uuid
        where (select count(*) from locked where stock >= qty and price = asked) = (select count(*) from wanted)
        on conflict (request_id) do nothing
        returning id, token
      ),
      taken as (
        update products p set stock = p.stock - l.qty, updated_at = now()
        from locked l, placed where p.slug = l.slug
        returning p.slug, p.name, p.stock, l.qty
      ),
      logged as (
        insert into stock_movements (slug, name, change, reason)
        select t.slug, t.name, -t.qty, 'Order EH-' || placed.id from taken t, placed
      ),
      remembered as (
        update customers c set name = ${name}::text, phone = ${phone}::text, area = ${area}::text, address = ${address}::text
        from placed where c.id = ${customer?.id ?? null}::uuid
      )
      select id::int, token, exists (select 1 from taken where stock = 0) as emptied from placed`;
    if (placed) {
      if (placed.emptied) updateTag(PRODUCTS_TAG);
      const origin = await siteOrigin();
      // Runs once the shopper has their answer, so a slow alert can't hold up an order.
      after(() => announceOrder({ id: placed.id, name, area, payment: input.payment, total, delivery, lines: full }, origin));
      return { id: placed.id, token: placed.token, inAccount: !!customer };
    }
    // Either the same attempt arrived twice, or someone else took the stock first.
    const [twin] = await sql`select id::int, token, customer_id is not null as "inAccount" from orders where request_id = ${input.requestId}::uuid`;
    if (twin) return { id: twin.id, token: twin.token, inAccount: twin.inAccount };
    updateTag(PRODUCTS_TAG);
    return { error: "Someone just bought one of these items. Check your basket and try again." };
  } catch (error) {
    console.error("placeOrder failed", error);
    return FAILED;
  }
}

/** The customer's mobile money transaction ID. Staff still check it before marking the order as paid. */
export async function sendPaymentRef(token: string, value: string): Promise<{ error?: string }> {
  const ref = text(value, 41).toUpperCase();
  if (!sql || !UUID.test(String(token))) return { error: "We couldn't find that order." };
  if (!/^[A-Z0-9][A-Z0-9. -]{4,39}$/.test(ref)) return { error: "Enter the transaction ID from your mobile money message." };
  try {
    const rows = await sql`
      update orders set payment_ref = ${ref}, updated_at = now()
      where token = ${token}::uuid and payment <> 'Cash on delivery' and paid_at is null and status = 'New'
      returning id`;
    if (!rows.length) return { error: "This order can't take a payment now. Refresh the page to see its status." };
  } catch (error) {
    console.error("sendPaymentRef failed", error);
    return { error: "That didn't send. Check your connection and try again." };
  }
  refresh();
  return {};
}
