import { sendNotification } from "web-push";
import { sql } from "@/lib/db";
import { money } from "@/lib/format";
import { amountDue, orderNumber, type PayMethod } from "@/lib/orders";
import { ACCESS } from "./access";

export const emailReady = () => !!(process.env.RESEND_API_KEY && process.env.ORDER_EMAIL_FROM);

/** Plain-text email through Resend. Never throws: an alert must not break what triggered it. */
export async function sendEmail(to: string[], subject: string, text: string, key?: string) {
  if (!emailReady() || !to.length) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json", ...(key ? { "idempotency-key": key } : {}) },
      body: JSON.stringify({ from: process.env.ORDER_EMAIL_FROM, to: to.slice(0, 50), subject, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) console.error("sendEmail refused", response.status);
    return response.ok;
  } catch (error) {
    console.error("sendEmail failed", error);
    return false;
  }
}

function vapid() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  return publicKey && privateKey ? { subject: "https://homesteading.ellalife.org", publicKey, privateKey } : null;
}
export const pushKey = () => vapid()?.publicKey ?? null;

type Subscription = { endpoint: string; p256dh: string; auth: string };
type Message = { title: string; body: string; url: string; tag: string };

export async function sendPush(subscriptions: Subscription[], message: Message) {
  const keys = vapid();
  if (!keys) return 0;
  const results = await Promise.all(
    subscriptions.map(async ({ endpoint, p256dh, auth }) => {
      try {
        await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), { vapidDetails: keys, TTL: 12 * 60 * 60, urgency: "high", timeout: 10_000 });
        return true;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        // The browser has dropped this subscription, so forget it.
        if (sql && (status === 404 || status === 410)) await sql`delete from push_subscriptions where endpoint = ${endpoint}`.catch(() => {});
        else console.error("sendPush failed", status ?? (error as Error).message);
        return false;
      }
    }),
  );
  return results.filter(Boolean).length;
}

type NewOrder = { id: number; name: string; area: string; payment: PayMethod; total: number; delivery: number | null; lines: { name: string; option: string; qty: number }[] };

/** Tells everyone who handles orders and asked to hear about them. Leaves out phone and address. */
export async function announceOrder(order: NewOrder, origin: string) {
  if (!sql) return;
  try {
    const roles = ACCESS.orders.roles as string[];
    // Their own access if the CEO chose it, otherwise their role's.
    const handles = sql`case when access is null or role = 'CEO' then role = any(${roles}) else 'orders' = any(access) end`;
    const [people, devices] = await sql.transaction([
      sql`select email from staff where status = 'Active' and order_emails and ${handles}`,
      // A device added with the shared login counts only until the CEO has an account.
      sql`
        select p.endpoint, p.p256dh, p.auth from push_subscriptions p left join staff s on s.id = p.staff_id
        where (s.status = 'Active' and ${handles})
          or (p.staff_id is null and not exists (select 1 from staff where role = 'CEO' and status = 'Active'))`,
    ]);
    const number = orderNumber(order.id);
    const amount = `${money(amountDue(order))}${order.delivery === null ? " plus delivery" : ""}`;
    const items = order.lines.map((l) => `${l.qty} x ${l.name}${l.option ? ` (${l.option})` : ""}`).join("\n");
    const url = `${origin}/studio/orders`;
    await Promise.all([
      sendEmail(people.map((p) => p.email), `New order ${number}, ${amount}`, `${order.name} in ${order.area} placed order ${number}.\n\n${items}\n\nTotal: ${amount}\nPayment: ${order.payment}\n\nOpen it in the studio:\n${url}\n\nYou can turn these emails off under My account in the studio.`, `order-${order.id}-${order.total}`),
      sendPush(devices as Subscription[], { title: `New order ${number}`, body: `${amount}, ${order.payment}, ${order.area}`, url: "/studio/orders", tag: `order-${order.id}` }),
    ]);
  } catch (error) {
    console.error("announceOrder failed", error);
  }
}
