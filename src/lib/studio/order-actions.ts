"use server";

import { refresh, updateTag } from "next/cache";
import { PRODUCTS_TAG } from "@/lib/db";
import { ORDER_STEPS } from "@/lib/orders";
import { FAILED, allow, type Result } from "./guard";
import type { OrderStatus } from "./types";

const MOVED = { error: "This order has already changed. Refresh to see where it is now." };

/** Moves an order on, only if it is still where the studio last saw it. */
export async function moveOrder(id: number, from: OrderStatus, to: OrderStatus): Promise<Result> {
  const access = await allow(to === "Refunded" ? "refunds" : "orders");
  if (access.error !== undefined) return access;
  const { db } = access;
  if (!Number.isInteger(id) || !Object.hasOwn(ORDER_STEPS, from) || !ORDER_STEPS[from].includes(to)) return FAILED;
  try {
    if (to === "Cancelled") {
      const rows = await db`
        with cancelled as (
          update orders set status = 'Cancelled', updated_at = now()
          where id = ${id} and status = ${from} returning id, lines
        ),
        back as (
          select l.slug, sum(l.qty)::int as qty
          from cancelled, jsonb_to_recordset(cancelled.lines) as l(slug text, qty int) group by l.slug
        ),
        stocked as (
          update products p set stock = p.stock + b.qty, updated_at = now()
          from back b where p.slug = b.slug returning p.slug, p.name, b.qty
        ),
        logged as (
          insert into stock_movements (slug, name, change, reason)
          select s.slug, s.name, s.qty, 'Order EH-' || cancelled.id || ' cancelled' from stocked s, cancelled
        )
        select id from cancelled`;
      if (!rows.length) return MOVED;
      updateTag(PRODUCTS_TAG);
    } else {
      // Mobile money must be confirmed before packing. Cash is collected on delivery.
      const rows = await db`
        update orders set status = ${to}::text, updated_at = now(),
          paid_at = case when ${to}::text = 'Delivered' then coalesce(paid_at, now()) else paid_at end
        where id = ${id} and status = ${from} and (payment = 'Cash on delivery' or paid_at is not null)
        returning id`;
      if (!rows.length) return MOVED;
    }
  } catch (error) {
    console.error("moveOrder failed", error);
    return FAILED;
  }
  refresh();
  return {};
}

export async function confirmPayment(id: number): Promise<Result> {
  const access = await allow("orders");
  if (access.error !== undefined) return access;
  const { db } = access;
  if (!Number.isInteger(id)) return FAILED;
  try {
    const rows = await db`
      update orders set paid_at = now(), updated_at = now()
      where id = ${id} and payment <> 'Cash on delivery' and paid_at is null and status = 'New' returning id`;
    if (!rows.length) return MOVED;
  } catch (error) {
    console.error("confirmPayment failed", error);
    return FAILED;
  }
  refresh();
  return {};
}
