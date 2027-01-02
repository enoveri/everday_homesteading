"use client";

import { ArrowRight, PackageX, ShoppingBag, TriangleAlert, Truck } from "lucide-react";
import Link from "next/link";
import { count, money, short } from "@/lib/format";
import { amountDue, orderNumber } from "@/lib/orders";
import { change, dailyRevenue, periods, ranked, summarise, totalBy, within } from "@/lib/studio/metrics";
import { shortDate } from "@/lib/studio/dates";
import { can, type Permission } from "@/lib/studio/access";
import { useStudio } from "@/lib/studio/live";
import { BarList, Spark, TrendChart } from "./charts";
import { Delta, PageHead, Panel, Pill, RangePicker, Tile, td, th } from "./ui";

export function Overview() {
  const { range, orders, placed, live: connected, expenses, products, customers, access } = useStudio();
  const { now, before } = periods(range);
  const a = summarise(orders, expenses, now);
  const b = summarise(orders, expenses, before);
  const trend = dailyRevenue(orders, now);
  const joined = (p: typeof now) => customers.filter((c) => c.joined >= p.from && c.joined <= p.to).length;
  const perDay = totalBy(a.sales, (o) => o.date, () => 1);
  const names = new Map(customers.map((c) => [c.id, c.name]));
  const best = ranked(totalBy(a.sales.flatMap((o) => o.lines), (l) => l.name, (l) => l.price * l.qty)).slice(0, 6);

  // Work to do and the latest orders are real once the shop is connected.
  const queue = connected ? placed : orders;
  const latest = connected
    ? placed.slice(0, 7).map((o) => ({ ...o, id: orderNumber(o.id), customer: o.name, total: amountDue(o) }))
    : within(orders, now).slice(0, 7).map((o) => ({ ...o, customer: names.get(o.customerId) }));
  const live = products.filter((p) => !p.hidden);
  const todo = ([
    { Icon: ShoppingBag, n: queue.filter((o) => o.status === "New").length, text: "new orders to pack", href: "/studio/orders", need: "orders" },
    { Icon: Truck, n: queue.filter((o) => o.status === "Out for delivery").length, text: "orders out for delivery", href: "/studio/orders", need: "orders" },
    { Icon: PackageX, n: live.filter((p) => p.stock === 0).length, text: "products out of stock", href: "/studio/inventory", need: "stock" },
    { Icon: TriangleAlert, n: live.filter((p) => p.stock > 0 && p.stock <= p.reorderAt).length, text: "products running low", href: "/studio/inventory", need: "stock" },
  ] satisfies { need: Permission; [key: string]: unknown }[]).filter((t) => can(access, t.need));

  return (
    <>
      <PageHead title="Overview"><RangePicker /></PageHead>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Tile label="Sales" value={`UGX ${short(a.revenue)}`}>
          <Delta value={change(a.revenue, b.revenue)} days={range} />
          <Spark values={trend.map((p) => p.value)} />
        </Tile>
        <Tile label="Orders" value={count(a.orders)}>
          <Delta value={change(a.orders, b.orders)} days={range} />
          <Spark values={trend.map((p) => perDay.get(p.date) ?? 0)} />
        </Tile>
        <Tile label="Average basket" value={money(a.basket)}>
          <Delta value={change(a.basket, b.basket)} days={range} />
        </Tile>
        <Tile label="New customers" value={count(joined(now))}>
          <Delta value={change(joined(now), joined(before))} days={range} />
        </Tile>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Sales by day" note="Leaves out cancelled and refunded orders">
          <TrendChart now={trend} before={dailyRevenue(orders, before)} label="Sales" />
        </Panel>
        {todo.length > 0 && <Panel title="Needs attention" flush>
          <ul className="divide-y divide-line border-t border-line">
            {todo.map(({ Icon, n, text, href }) => (
              <li key={text}>
                <Link href={href} className="flex items-center gap-4 px-5 py-4 hover:bg-soft">
                  <Icon className="size-6 flex-none text-brand" aria-hidden="true" />
                  <span className="flex-1"><b className="text-xl">{n}</b> {text}</span>
                  <ArrowRight className="size-5 text-muted" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>}
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Latest orders" flush action={can(access, "orders") && <Link href="/studio/orders" className="font-semibold underline-offset-4 hover:underline">All orders</Link>}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line">
                <tr><th className={th}>Order</th><th className={`${th} hidden sm:table-cell`}>Customer</th><th className={`${th} hidden sm:table-cell`}>Status</th><th className={`${th} text-right`}>Total</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {latest.map((o) => (
                  <tr key={o.id}>
                    <td className={td}><b>{o.id}</b><br /><span className="text-sm text-muted">{shortDate(o.date)}</span><br /><span className="sm:hidden"><Pill>{o.status}</Pill></span></td>
                    <td className={`${td} hidden sm:table-cell`}>{o.customer}</td>
                    <td className={`${td} hidden sm:table-cell`}><Pill>{o.status}</Pill></td>
                    <td className={`${td} whitespace-nowrap text-right font-semibold tabular-nums`}>{money(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Best sellers" note="By sales value, share of these six"><BarList rows={best} format={(n) => short(n)} /></Panel>
      </div>
    </>
  );
}
