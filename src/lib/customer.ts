import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { UUID, sql } from "./db";
import type { MyOrder } from "./orders";

/** Customer sign-in. Separate from staff in every way: own table, own cookie, own signature. */
export const CUSTOMER_COOKIE = "shop_session";
export const CUSTOMER_SECONDS = 30 * 24 * 60 * 60;

export type Customer = { id: string; name: string; email: string; phone: string; area: string; address: string };

function sign(payload: string) {
  const key = process.env.STUDIO_SESSION_SECRET;
  // The prefix stops a customer's signature from ever being valid for the studio.
  return key && key.length >= 32 ? createHmac("sha256", key).update(`customer:${payload}`).digest() : null;
}

/** Null when Google sign-in isn't set up; the shop then works without accounts. */
export const googleClientId = () => (sql && sign("") && process.env.GOOGLE_CLIENT_ID) || null;

export function createCustomerSession(id: string) {
  const payload = `${id}.${Date.now() + CUSTOMER_SECONDS * 1000}`;
  const signature = sign(payload);
  if (!signature) throw new Error("Customer sign-in is not configured.");
  return `${payload}.${signature.toString("base64url")}`;
}

function readCustomerSession(token: string | undefined) {
  const [id, expires, signature, ...rest] = token?.split(".") ?? [];
  if (!signature || rest.length || !UUID.test(id)) return null;
  const expected = sign(`${id}.${expires}`);
  const given = Buffer.from(signature, "base64url");
  if (!expected || given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return Number(expires) > Date.now() ? id : null;
}

/** Who is shopping, or null. Costs no database read for people who aren't signed in. */
export const currentCustomer = cache(async (): Promise<Customer | null> => {
  await connection(); // The session check reads the clock, so it needs a real request.
  const id = readCustomerSession((await cookies()).get(CUSTOMER_COOKIE)?.value);
  if (!id || !sql) return null;
  const [row] = await sql`select id::text, name, email, phone, area, address from customers where id = ${id}::uuid`;
  return (row as Customer) ?? null;
});

export async function customerOrders(customer: Customer): Promise<MyOrder[]> {
  if (!sql) return [];
  const rows = await sql`
    select id::int, token::text, status, total + coalesce(delivery, 0) as total,
      to_char(created_at at time zone 'Africa/Kampala', 'YYYY-MM-DD') as date
    from orders where customer_id = ${customer.id}::uuid order by id desc limit 100`;
  return rows as MyOrder[];
}
