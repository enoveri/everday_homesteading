"use client";

import { departments } from "@/lib/catalogue";
import { count, money, percent, short } from "@/lib/format";
import { weekday } from "@/lib/studio/dates";
import { change, dailyRevenue, periods, ranked, sum, summarise, totalBy, within, type Period } from "@/lib/studio/metrics";
import { sampleTraffic } from "@/lib/studio/sample";
import { useStudio } from "@/lib/studio/store";
import { BarList, BusyGrid, TrendChart } from "./charts";
import { Delta, PageHead, Panel, RangePicker, Tile, td, th } from "./ui";

export function Analytics() {
  const { range, orders, expenses, customers } = useStudio();
  const { now, before } = periods(range);
  const a = summarise(orders, expenses, now);
  const b = summarise(orders, expenses, before);

  const traffic = (p: Period) => {
    const days = within(sampleTraffic, p);
    return {
      visits: sum(days.map((d) => d.visits)),
      baskets: sum(days.map((d) => d.baskets)),
      checkouts: sum(days.map((d) => d.checkouts)),
      placed: within(orders, p).length,
    };
  };
  const t = traffic(now);
  const u = traffic(before);
  const steps = [
    { name: "Visited the shop", n: t.visits },
    { name: "Added to basket", n: t.baskets },
    { name: "Started checkout", n: t.checkouts },
    { name: "Placed an order", n: t.placed },
  ];

  const lines = a.sales.flatMap((o) => o.lines);
  const label = new Map<string, string>(departments.map((d) => [d.slug, d.name]));
  const byDepartment = ranked(totalBy(lines, (l) => label.get(l.department) ?? "Other", (l) => l.price * l.qty));

  const joined = new Map(customers.map((c) => [c.id, c.joined]));
  const returning = a.sales.filter((o) => (joined.get(o.customerId) ?? "") < now.from);
  const returnShare = a.sales.length ? returning.length / a.sales.length : 0;
  const returnBefore = b.sales.length ? b.sales.filter((o) => (joined.get(o.customerId) ?? "") < before.from).length / b.sales.length : 0;

  // Rows run Monday to Sunday, columns are three-hour slots.
  const busy = Array.from({ length: 7 }, () => Array<number>(8).fill(0));
  for (const o of a.sales) busy[(weekday(o.date) + 6) % 7][Math.floor(o.hour / 3)]++;

  const sold = totalBy(lines, (l) => l.name, (l) => l.qty);
  const value = totalBy(lines, (l) => l.name, (l) => l.price * l.qty);
  const profit = totalBy(lines, (l) => l.name, (l) => (l.price - l.cost) * l.qty);
  const top = ranked(profit).slice(0, 10);

  return (
    <>
      <PageHead title="Analytics"><RangePicker /></PageHead>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Tile label="Shop visits" value={count(t.visits)}><Delta value={change(t.visits, u.visits)} days={range} /></Tile>
        <Tile label="Visits that order" value={percent(t.placed / Math.max(1, t.visits), 1)}><Delta value={change(t.placed / Math.max(1, t.visits), u.placed / Math.max(1, u.visits))} days={range} /></Tile>
        <Tile label="Average basket" value={money(a.basket)}><Delta value={change(a.basket, b.basket)} days={range} /></Tile>
        <Tile label="Orders from earlier customers" value={percent(returnShare)}><Delta value={change(returnShare, returnBefore)} days={range} /></Tile>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Sales by day"><TrendChart now={dailyRevenue(orders, now)} before={dailyRevenue(orders, before)} label="Sales" /></Panel>
        <Panel title="From visit to order" note="Share of all visits reaching each step">
          <ol className="space-y-4">
            {steps.map((s, i) => (
              <li key={s.name}>
                <div className="mb-1 flex justify-between gap-3"><span className="font-medium">{s.name}</span><span className="tabular-nums"><b>{count(s.n)}</b> <span className="text-sm text-muted">{percent(s.n / Math.max(1, t.visits))}</span></span></div>
                <div className="h-6 rounded-r bg-soft"><div className="h-full rounded-r bg-[#2f7d4a]" style={{ width: `${(s.n / Math.max(1, t.visits)) * 100}%` }} /></div>
                {i > 0 && <p className="mt-1 text-sm text-muted">{percent(1 - s.n / Math.max(1, steps[i - 1].n))} left before this step</p>}
              </li>
            ))}
          </ol>
        </Panel>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Panel title="Sales by department"><BarList rows={byDepartment} format={(n) => short(n)} /></Panel>
        <div className="grid min-w-0 content-start gap-3">
          <Panel title="Busiest times" note="Orders by day and time they were placed"><BusyGrid cells={busy} /></Panel>
          <Panel title="Sales by area"><BarList rows={ranked(totalBy(a.sales, (o) => o.area, (o) => o.total))} format={(n) => short(n)} /></Panel>
        </div>
      </div>
      <Panel title="Most profitable products" className="mt-3" flush>
        <div className="overflow-x-auto">
          <table className="w-full tabular-nums">
            <thead className="border-y border-line"><tr><th className={th}>Product</th><th className={`${th} hidden text-right sm:table-cell`}>Sold</th><th className={`${th} hidden text-right sm:table-cell`}>Sales</th><th className={`${th} text-right`}>Gross profit</th></tr></thead>
            <tbody className="divide-y divide-line">
              {top.map((p) => (
                <tr key={p.key}><td className={`${td} font-semibold`}>{p.key}</td><td className={`${td} hidden text-right sm:table-cell`}>{count(sold.get(p.key) ?? 0)}</td><td className={`${td} hidden text-right sm:table-cell`}>{money(value.get(p.key) ?? 0)}</td><td className={`${td} whitespace-nowrap text-right font-semibold`}>{money(p.value)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
