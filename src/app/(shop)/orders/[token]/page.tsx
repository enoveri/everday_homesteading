import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContactLinks } from "@/components/contact-links";
import { PaymentRef } from "@/components/payment-ref";
import { readOrder, readSettings, sql } from "@/lib/db";
import { money } from "@/lib/format";
import { amountDue, deliveryText, orderNumber, type PlacedOrder } from "@/lib/orders";
import { NO_SETTINGS, payTo, type ShopSettings } from "@/lib/settings";
import { longDate } from "@/lib/studio/dates";

// The link itself is the key to the order, so keep it out of search engines and other sites' logs.
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "same-origin" };

const STEPS = ["New", "Packing", "Out for delivery", "Delivered"] as const;
const STEP_NAMES = { New: "Order received", Packing: "Being packed", "Out for delivery": "On its way", Delivered: "Delivered" };

export default function OrderPage({ params }: PageProps<"/orders/[token]">) {
  return (
    <div className="wrap max-w-3xl pt-10">
      <Suspense fallback={<p role="status" className="py-20 text-center text-muted">Opening your order…</p>}>
        <Details params={params} />
      </Suspense>
    </div>
  );
}

async function Details({ params }: Pick<PageProps<"/orders/[token]">, "params">) {
  const { token } = await params;
  // Read fresh, so nobody is shown an old payment number.
  const [order, { settings }] = await Promise.all([readOrder(token), sql ? readSettings(sql) : { settings: NO_SETTINGS }]);
  if (!order) notFound();
  const at = STEPS.findIndex((s) => s === order.status);
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-[-0.04em]">{at < 0 ? `Order ${order.status.toLowerCase()}` : at === 0 ? `Thank you, ${order.name.split(" ")[0]}` : STEP_NAMES[STEPS[at]]}</h1>
      <p className="mt-1 text-muted">Order <b className="text-ink">{orderNumber(order.id)}</b>, placed {longDate(order.date)} at {order.time}</p>
      {at >= 0 && (
        <ol className="mt-8 grid grid-cols-4 gap-2">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === at ? "step" : undefined} className={`border-t-4 pt-2 text-sm font-semibold ${i <= at ? "border-brand" : "border-line text-muted"}`}>{STEP_NAMES[s]}</li>
          ))}
        </ol>
      )}
      {at >= 0 && <Payment order={order} token={token} settings={settings} />}
      <h2 className="mt-10 text-2xl font-extrabold tracking-tight">What you ordered</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {order.lines.map((l) => (
          <li key={l.slug + l.option} className="flex justify-between gap-4 py-3">
            <span>{l.qty} × {l.name}{l.option && <span className="block text-sm text-muted">{l.option}</span>}</span>
            <span className="whitespace-nowrap font-semibold">{money(l.price * l.qty)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex justify-between gap-4"><span>Delivery to {order.area}</span><span className="font-semibold">{deliveryText(order.delivery)}</span></p>
      <p className="mt-2 flex justify-between text-2xl font-extrabold tracking-tight"><span>Total</span><span>{money(amountDue(order))}</span></p>
      <ContactLinks settings={settings} className="mt-8" link="text-brand" />
      <p className="mt-6 text-sm text-muted">Keep this page&apos;s link to follow your order. Anyone with the link can see it.</p>
    </>
  );
}

function Payment({ order, token, settings }: { order: PlacedOrder; token: string; settings: ShopSettings }) {
  const due = money(amountDue(order));
  const box = "mt-8 rounded-[28px] bg-soft p-6";
  if (order.paid) return <section className={box}><h2 className="text-xl font-bold">Paid with {order.payment === "Cash on delivery" ? "cash" : order.payment}</h2><p className="mt-1">We&apos;ve received {due}.</p></section>;
  if (order.payment === "Cash on delivery") return <section className={box}><h2 className="text-xl font-bold">Pay cash on delivery</h2><p className="mt-1">We&apos;ll call you to confirm. Have {due}{order.delivery === null && " plus the delivery fee"} ready for the rider.</p></section>;
  const to = payTo(settings, order.payment);
  if (!to) return <section className={box}><h2 className="text-xl font-bold">Pay with {order.payment}</h2><p className="mt-1">We&apos;ll call you to confirm the order and give you the number to pay. Please don&apos;t send money before we call.</p></section>;
  return (
    <section className={box}>
      <h2 className="text-xl font-bold">Pay with {order.payment}</h2>
      <dl className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-3">
        <div><dt className="text-sm text-muted">Send to</dt><dd className="text-lg font-bold">{to.number}</dd><dd className="text-sm">{to.name}</dd></div>
        <div><dt className="text-sm text-muted">Amount</dt><dd className="text-lg font-bold">{due}</dd></div>
        <div><dt className="text-sm text-muted">Reason</dt><dd className="text-lg font-bold">{orderNumber(order.id)}</dd></div>
      </dl>
      {order.delivery === null && <p className="mt-3">This doesn&apos;t include delivery. We&apos;ll call you to agree that fee.</p>}
      <p className="mt-3">Check that the name matches before you enter your PIN. We start packing once we&apos;ve confirmed the payment.</p>
      <PaymentRef token={token} sent={order.paymentRef} />
    </section>
  );
}
