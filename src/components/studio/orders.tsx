"use client";

import { Download, Search } from "lucide-react";
import { useState } from "react";
import { downloadCsv } from "@/lib/csv";
import { money } from "@/lib/format";
import { longDate, shortDate } from "@/lib/studio/dates";
import { periods, within } from "@/lib/studio/metrics";
import { useStudio } from "@/lib/studio/live";
import { setOrderStatus } from "@/lib/studio/store";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/studio/types";
import { Nothing, PAGE, PageHead, Pager, Pill, RangePicker, Sheet, Tabs, button, input, td, th } from "./ui";

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  New: { to: "Packing", label: "Start packing" },
  Packing: { to: "Out for delivery", label: "Send out for delivery" },
  "Out for delivery": { to: "Delivered", label: "Mark as delivered" },
};

export function Orders() {
  const { range, orders, customers } = useStudio();
  const [tab, setTab] = useState<OrderStatus | "All">("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  const people = new Map(customers.map((c) => [c.id, c]));
  const inRange = within(orders, periods(range).now);
  const q = query.trim().toLowerCase();
  const found = inRange.filter(
    (o) => !q || [o.id, people.get(o.customerId)?.name, o.area, ...o.lines.map((l) => l.name)].join(" ").toLowerCase().includes(q),
  );
  const shown = found.filter((o) => tab === "All" || o.status === tab);
  const start = Math.min(page, Math.max(0, Math.ceil(shown.length / PAGE) - 1));
  const open = orders.find((o) => o.id === openId);

  return (
    <>
      <PageHead title="Orders">
        <RangePicker />
        <button
          type="button"
          className={button.plain}
          onClick={() =>
            downloadCsv("orders.csv", ["Order", "Date", "Customer", "Area", "Items", "Payment", "Status", "Total UGX"],
              shown.map((o) => [o.id, o.date, people.get(o.customerId)?.name ?? "", o.area, o.lines.reduce((n, l) => n + l.qty, 0), o.payment, o.status, o.total]))
          }
        >
          <Download className="size-4" aria-hidden="true" /> Export
        </button>
      </PageHead>
      <section className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        <div className="flex flex-col gap-2 border-b border-line p-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
          <Tabs
            label="Order status"
            value={tab}
            onChange={(t) => { setTab(t); setPage(0); }}
            options={[{ value: "All", label: "All", count: found.length }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s, count: found.filter((o) => o.status === s).length }))]}
          />
          <label className="relative block 2xl:w-72">
            <span className="sr-only">Search orders</span>
            <Search className="absolute left-3 top-3.5 size-4 text-muted" aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} placeholder="Order, customer or product" className={`${input} pl-9`} />
          </label>
        </div>
        {shown.length ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line">
                <tr>
                  <th className={th}>Order</th>
                  <th className={`${th} hidden md:table-cell`}>Customer</th>
                  <th className={`${th} hidden lg:table-cell`}>Payment</th>
                  <th className={`${th} hidden sm:table-cell`}>Status</th>
                  <th className={`${th} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.slice(start * PAGE, (start + 1) * PAGE).map((o) => (
                  <tr key={o.id} className="hover:bg-soft/60">
                    <td className={td}>
                      <button type="button" onClick={() => setOpenId(o.id)} className="py-1 font-bold underline-offset-4 hover:underline">{o.id}</button>
                      <p className="whitespace-nowrap text-sm text-muted">{shortDate(o.date)}, {String(o.hour).padStart(2, "0")}:00</p>
                      <span className="sm:hidden"><Pill>{o.status}</Pill></span>
                    </td>
                    <td className={`${td} hidden md:table-cell`}>{people.get(o.customerId)?.name}<p className="text-sm text-muted">{o.area}</p></td>
                    <td className={`${td} hidden lg:table-cell`}>{o.payment}</td>
                    <td className={`${td} hidden sm:table-cell`}><Pill>{o.status}</Pill></td>
                    <td className={`${td} whitespace-nowrap text-right font-semibold tabular-nums`}>{money(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Nothing>No orders match. Try another status, search or period.</Nothing>
        )}
        <Pager page={start} total={shown.length} onPage={setPage} />
      </section>
      {open && <OrderSheet key={open.id} order={open} customer={people.get(open.customerId)} onClose={() => setOpenId(null)} />}
    </>
  );
}

function OrderSheet({ order, customer, onClose }: { order: Order; customer?: { name: string; email: string }; onClose: () => void }) {
  const [confirm, setConfirm] = useState<OrderStatus | null>(null);
  const { live } = useStudio();
  const next = NEXT[order.status];
  const undo: OrderStatus | null = next ? "Cancelled" : order.status === "Delivered" ? "Refunded" : null;
  return (
    <Sheet title={order.id} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-3"><Pill>{order.status}</Pill><span className="text-muted">{longDate(order.date)}</span></div>
      <dl className="mt-5 grid grid-cols-2 gap-4">
        <div><dt className="text-sm text-muted">Customer</dt><dd className="font-semibold">{customer?.name}</dd><dd className="break-words text-sm">{customer?.email}</dd></div>
        <div><dt className="text-sm text-muted">Deliver to</dt><dd className="font-semibold">{order.area}</dd></div>
        <div><dt className="text-sm text-muted">Payment</dt><dd className="font-semibold">{order.payment}</dd></div>
      </dl>
      <table className="mt-6 w-full">
        <thead><tr className="border-b border-line"><th className="py-2 text-left text-sm text-muted">Product</th><th className="py-2 text-right text-sm text-muted">Quantity</th><th className="py-2 text-right text-sm text-muted">Amount</th></tr></thead>
        <tbody className="divide-y divide-line">
          {order.lines.map((l) => (
            <tr key={l.slug}><td className="py-3 pr-3">{l.name}</td><td className="py-3 text-right tabular-nums">{l.qty}</td><td className="whitespace-nowrap py-3 pl-3 text-right tabular-nums">{money(l.price * l.qty)}</td></tr>
          ))}
        </tbody>
        <tfoot><tr className="border-t-2 border-ink text-lg font-extrabold"><td className="py-3" colSpan={2}>Total</td><td className="whitespace-nowrap py-3 text-right">{money(order.total)}</td></tr></tfoot>
      </table>
      <div className="mt-auto space-y-3 pt-8">
        {confirm ? (
          <div className="rounded-2xl bg-soft p-4">
            <p className="font-semibold">
              {confirm === "Cancelled" ? (live ? "Cancel this sample order? Your real stock won't change." : "Cancel this order and return its items to stock?") : `Record a refund of ${money(order.total)}? Items are not returned to stock.`}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" className={button.danger} onClick={() => { setOrderStatus(order, confirm); setConfirm(null); }}>{confirm === "Cancelled" ? "Cancel order" : "Record refund"}</button>
              <button type="button" className={button.plain} onClick={() => setConfirm(null)}>Keep order</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {next && <button type="button" className={`${button.primary} flex-1`} onClick={() => setOrderStatus(order, next.to)}>{next.label}</button>}
            {undo && <button type="button" className={button.danger} onClick={() => setConfirm(undo)}>{undo === "Cancelled" ? "Cancel order" : "Refund"}</button>}
          </div>
        )}
      </div>
    </Sheet>
  );
}
