"use client";

import { Download, Phone, RefreshCw, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { downloadCsv } from "@/lib/csv";
import { money } from "@/lib/format";
import { ORDER_STEPS, amountDue, deliveryText, orderNumber, paymentState, type LiveOrder } from "@/lib/orders";
import { longDate, shortDate } from "@/lib/studio/dates";
import type { Result } from "@/lib/studio/guard";
import { can } from "@/lib/studio/access";
import { useStudio } from "@/lib/studio/live";
import { confirmPayment, moveOrder } from "@/lib/studio/order-actions";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/studio/types";
import { Nothing, PAGE, PageHead, Pager, Pill, Sheet, Tabs, button, input, td, th } from "./ui";

const LABELS: Partial<Record<OrderStatus, string>> = { Packing: "Start packing", "Out for delivery": "Send out for delivery", Delivered: "Mark as delivered" };

/** Real orders from the shop's checkout. */
export function LiveOrders() {
  const { placed } = useStudio();
  const router = useRouter();
  const [refreshing, refresh] = useTransition();
  const [tab, setTab] = useState<OrderStatus | "All">("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<number | null>(null);

  // New orders appear without reloading while this screen is open.
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && router.refresh(), 60_000);
    return () => clearInterval(timer);
  }, [router]);

  const q = query.trim().toLowerCase();
  const found = placed.filter((o) => !q || [orderNumber(o.id), o.name, o.phone, o.area, o.paymentRef, ...o.lines.map((l) => l.name)].join(" ").toLowerCase().includes(q));
  const shown = found.filter((o) => tab === "All" || o.status === tab);
  const start = Math.min(page, Math.max(0, Math.ceil(shown.length / PAGE) - 1));
  const open = placed.find((o) => o.id === openId);

  return (
    <>
      <PageHead title="Orders">
        <button type="button" className={button.plain} disabled={refreshing} onClick={() => refresh(() => router.refresh())}><RefreshCw className="size-4" aria-hidden="true" /> Refresh</button>
        <button
          type="button"
          className={button.plain}
          onClick={() => downloadCsv("orders.csv", ["Order", "Date", "Time", "Customer", "Phone", "Area", "Directions", "Items", "Payment", "Paid", "Transaction ID", "Status", "Items UGX", "Delivery UGX", "Total UGX"],
            shown.map((o) => [orderNumber(o.id), o.date, o.time, o.name, o.phone, o.area, o.address, o.lines.map((l) => `${l.qty} x ${l.name}${l.option ? ` (${l.option})` : ""}`).join("; "), o.payment, paymentState(o), o.paymentRef ?? "", o.status, o.total, o.delivery ?? "By phone", amountDue(o)]))}
        >
          <Download className="size-4" aria-hidden="true" /> Export
        </button>
      </PageHead>
      <section className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        <div className="flex flex-col gap-2 border-b border-line p-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
          <Tabs label="Order status" value={tab} onChange={(t) => { setTab(t); setPage(0); }} options={[{ value: "All", label: "All", count: found.length }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s, count: found.filter((o) => o.status === s).length }))]} />
          <label className="relative block 2xl:w-72">
            <span className="sr-only">Search orders</span>
            <Search className="absolute left-3 top-3.5 size-4 text-muted" aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} placeholder="Order, customer, phone or product" className={`${input} pl-9`} />
          </label>
        </div>
        {shown.length ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line">
                <tr><th className={th}>Order</th><th className={`${th} hidden md:table-cell`}>Customer</th><th className={`${th} hidden sm:table-cell`}>Payment</th><th className={`${th} hidden sm:table-cell`}>Status</th><th className={`${th} text-right`}>Total</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.slice(start * PAGE, (start + 1) * PAGE).map((o) => (
                  <tr key={o.id} className="hover:bg-soft/60">
                    <td className={td}>
                      <button type="button" onClick={() => setOpenId(o.id)} className="py-1 font-bold underline-offset-4 hover:underline">{orderNumber(o.id)}</button>
                      <p className="whitespace-nowrap text-sm text-muted">{shortDate(o.date)}, {o.time}</p>
                      <span className="sm:hidden"><Pill>{o.status}</Pill></span>
                    </td>
                    <td className={`${td} hidden md:table-cell`}>{o.name}<p className="text-sm text-muted">{o.area}</p></td>
                    <td className={`${td} hidden sm:table-cell`}>{o.payment}<p className="text-sm"><Pill>{paymentState(o)}</Pill></p></td>
                    <td className={`${td} hidden sm:table-cell`}><Pill>{o.status}</Pill></td>
                    <td className={`${td} whitespace-nowrap text-right font-semibold tabular-nums`}>{money(amountDue(o))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Nothing>{placed.length ? "No orders match. Try another status or search." : "No orders yet. They appear here as soon as someone checks out."}</Nothing>
        )}
        <Pager page={start} total={shown.length} onPage={setPage} />
      </section>
      {open && <OrderSheet key={open.id} order={open} onClose={() => setOpenId(null)} />}
    </>
  );
}

function OrderSheet({ order, onClose }: { order: LiveOrder; onClose: () => void }) {
  const [asking, setAsking] = useState<OrderStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const run = (action: () => Promise<Result>) =>
    start(async () => {
      const result = await action().catch(() => ({ error: "That didn't save. Check your connection and try again." }));
      setError(result.error ?? "");
      setAsking(null);
    });
  const { access } = useStudio();
  const unpaid = !order.paid && order.payment !== "Cash on delivery";
  const next = ORDER_STEPS[order.status].find((s) => s in LABELS);
  const undo = ORDER_STEPS[order.status].find((s) => !(s in LABELS) && (s !== "Refunded" || can(access, "refunds")));
  return (
    <Sheet title={orderNumber(order.id)} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-3"><Pill>{order.status}</Pill><span className="text-muted">{longDate(order.date)}, {order.time}</span></div>
      <dl className="mt-5 space-y-4">
        <div><dt className="text-sm text-muted">Customer</dt><dd className="font-semibold">{order.name}</dd><dd><a href={`tel:${order.phone}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand underline-offset-4 hover:underline"><Phone className="size-4" aria-hidden="true" />{order.phone}</a></dd></div>
        <div><dt className="text-sm text-muted">Deliver to</dt><dd className="font-semibold">{order.area}</dd><dd className="break-words">{order.address}</dd></div>
        {order.note && <div><dt className="text-sm text-muted">Note</dt><dd className="break-words">{order.note}</dd></div>}
        <div><dt className="text-sm text-muted">Payment</dt><dd className="font-semibold">{order.payment} <Pill>{paymentState(order)}</Pill></dd>{order.paymentRef && <dd>Transaction ID <b className="break-all">{order.paymentRef}</b></dd>}</div>
      </dl>
      <table className="mt-6 w-full">
        <thead><tr className="border-b border-line"><th className="py-2 text-left text-sm text-muted">Product</th><th className="py-2 text-right text-sm text-muted">Quantity</th><th className="py-2 text-right text-sm text-muted">Amount</th></tr></thead>
        <tbody className="divide-y divide-line">
          {order.lines.map((l) => (
            <tr key={l.slug + l.option}><td className="py-3 pr-3">{l.name}{l.option && <span className="block text-sm text-muted">{l.option}</span>}</td><td className="py-3 text-right tabular-nums">{l.qty}</td><td className="whitespace-nowrap py-3 pl-3 text-right tabular-nums">{money(l.price * l.qty)}</td></tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-line"><td className="py-3" colSpan={2}>Delivery</td><td className="py-3 text-right">{order.delivery === null ? "Agree by phone" : deliveryText(order.delivery)}</td></tr>
          <tr className="border-t-2 border-ink text-lg font-extrabold"><td className="py-3" colSpan={2}>{order.delivery === null ? "Total, without delivery" : "Total"}</td><td className="whitespace-nowrap py-3 text-right">{money(amountDue(order))}</td></tr>
        </tfoot>
      </table>
      <div className="mt-auto space-y-3 pt-8">
        <p role="alert" className="font-semibold text-offer">{error}</p>
        {asking ? (
          <div className="rounded-2xl bg-soft p-4">
            <p className="font-semibold">
              {asking === "Cancelled" ? `Cancel this order and return its items to stock?${order.paid ? " It has been paid, so you also need to send the money back yourself." : ""}` : `Record a refund of ${money(amountDue(order))}? Send the money yourself. Items are not returned to stock.`}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={busy} className={button.danger} onClick={() => run(() => moveOrder(order.id, order.status, asking))}>{asking === "Cancelled" ? "Cancel order" : "Record refund"}</button>
              <button type="button" className={button.plain} onClick={() => setAsking(null)}>Keep order</button>
            </div>
          </div>
        ) : (
          <>
            {unpaid && order.status === "New" && <p className="text-sm text-muted">Check that {money(amountDue(order))} has arrived in your {order.payment} account before you confirm it.</p>}
            <div className="flex flex-wrap gap-2">
              {unpaid && order.status === "New" ? (
                <button type="button" disabled={busy} className={`${button.primary} flex-1`} onClick={() => run(() => confirmPayment(order.id))}>Payment received</button>
              ) : next && (
                <button type="button" disabled={busy} className={`${button.primary} flex-1`} onClick={() => run(() => moveOrder(order.id, order.status, next))}>{next === "Delivered" && !order.paid ? "Delivered and cash collected" : LABELS[next]}</button>
              )}
              {undo && <button type="button" disabled={busy} className={button.danger} onClick={() => setAsking(undo)}>{undo === "Cancelled" ? "Cancel order" : "Refund"}</button>}
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
