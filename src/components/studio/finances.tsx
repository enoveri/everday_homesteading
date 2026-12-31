"use client";

import { Download, Plus } from "lucide-react";
import { useState } from "react";
import { downloadCsv } from "@/lib/csv";
import { money, percent, short } from "@/lib/format";
import { TODAY, addDays, shortDate } from "@/lib/studio/dates";
import { change, periods, ranked, sum, summarise, totalBy, within } from "@/lib/studio/metrics";
import { useStudio } from "@/lib/studio/live";
import { addExpense } from "@/lib/studio/store";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/studio/types";
import { BarList, PairColumns } from "./charts";
import { Delta, Field, Nothing, PAGE, PageHead, Pager, Panel, RangePicker, Sheet, Tile, button, input, td, th } from "./ui";

/** Days covered by each column, chosen to give six or seven columns. */
const BUCKET = { 7: 1, 30: 5, 90: 15 } as const;

export function Finances() {
  const { range, orders, expenses } = useStudio();
  const [adding, setAdding] = useState(false);
  const [page, setPage] = useState(0);
  const { now, before } = periods(range);
  const a = summarise(orders, expenses, now);
  const b = summarise(orders, expenses, before);
  const spent = within(expenses, now);
  const spentBefore = totalBy(within(expenses, before), (e) => e.category, (e) => e.amount);
  const spentNow = totalBy(spent, (e) => e.category, (e) => e.amount);
  const start = Math.min(page, Math.max(0, Math.ceil(spent.length / PAGE) - 1));

  const size = BUCKET[range];
  const buckets = Array.from({ length: range / size }, (_, i) => {
    const from = addDays(now.from, i * size);
    const s = summarise(orders, expenses, { from, to: addDays(from, size - 1) });
    return { label: shortDate(from), a: s.revenue, b: s.cost + s.spending };
  });

  type Line = { name: string; now: number; before: number; strong?: boolean };
  const statement: Line[] = [
    { name: "Sales", now: a.revenue, before: b.revenue, strong: true },
    { name: "Cost of goods sold", now: -a.cost, before: -b.cost },
    { name: "Gross profit", now: a.gross, before: b.gross, strong: true },
    ...EXPENSE_CATEGORIES.filter((c) => spentNow.has(c) || spentBefore.has(c)).map((c) => ({ name: c, now: -(spentNow.get(c) ?? 0), before: -(spentBefore.get(c) ?? 0) })),
    { name: "Net profit", now: a.net, before: b.net, strong: true },
  ];
  const signed = (n: number) => (n < 0 ? `−${money(-n)}` : money(n));

  return (
    <>
      <PageHead title="Finances">
        <RangePicker />
        <button type="button" className={button.plain} onClick={() => downloadCsv("profit-and-loss.csv", ["Line", `${now.from} to ${now.to}`, `${before.from} to ${before.to}`], statement.map((l) => [l.name, l.now, l.before]))}>
          <Download className="size-4" aria-hidden="true" /> Export
        </button>
        <button type="button" className={button.primary} onClick={() => setAdding(true)}><Plus className="size-4" aria-hidden="true" /> Add expense</button>
      </PageHead>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-2xl bg-brand p-6 text-white md:row-span-2">
          <p className="font-semibold">Net profit, last {range} days</p>
          <p className="mt-2 text-5xl font-extrabold tracking-[-0.04em] lg:text-6xl">{a.net < 0 && "−"}UGX {short(Math.abs(a.net))}</p>
          <p className="mt-3 max-w-md text-lg">
            {a.revenue ? `${a.net < 0 ? "A loss" : "A profit"} of ${percent(Math.abs(a.net) / a.revenue)} of sales. ` : ""}
            The {range} days before {b.net < 0 ? "lost" : "made"} UGX {short(Math.abs(b.net))}.
          </p>
          {range === 7 && <p className="mt-2">Monthly bills such as wages land on single days, so short periods swing a lot.</p>}
        </div>
        <Tile label="Sales" value={`UGX ${short(a.revenue)}`}><Delta value={change(a.revenue, b.revenue)} days={range} /></Tile>
        <Tile label="Gross profit" value={`UGX ${short(a.gross)}`}><Delta value={change(a.gross, b.gross)} days={range} /></Tile>
        <Tile label="Running costs" value={`UGX ${short(a.spending)}`}><Delta value={change(a.spending, b.spending)} goodWhenUp={false} days={range} /></Tile>
        <Tile label="Refunds" value={`UGX ${short(a.refunds)}`}><Delta value={change(a.refunds, b.refunds)} goodWhenUp={false} days={range} /></Tile>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Money in and out" note={size === 1 ? "By day" : `In ${size}-day blocks, labelled by first day`}><PairColumns data={buckets} names={["Sales", "Goods and running costs"]} /></Panel>
        <Panel title="How customers paid"><BarList rows={ranked(totalBy(a.sales, (o) => o.payment, (o) => o.total))} format={(n) => short(n)} /></Panel>
      </div>
      <div className="mt-3 grid items-start gap-3 xl:grid-cols-2">
        <Panel title="Profit and loss" flush>
          <div className="overflow-x-auto">
            <table className="w-full tabular-nums">
              <thead className="border-y border-line"><tr><th className={th}>UGX</th><th className={`${th} text-right`}>Last {range} days</th><th className={`${th} hidden text-right sm:table-cell`}>{range} days before</th></tr></thead>
              <tbody className="divide-y divide-line">
                {statement.map((l) => (
                  <tr key={l.name} className={l.strong ? "bg-soft font-bold" : ""}>
                    <th scope="row" className={`${td} text-left ${l.strong ? "" : "font-normal"}`}>{l.name}</th>
                    <td className={`${td} whitespace-nowrap text-right`}>{signed(l.now)}</td>
                    <td className={`${td} hidden whitespace-nowrap text-right sm:table-cell`}>{signed(l.before)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Expenses" note={`${spent.length} payments, ${money(sum(spent.map((e) => e.amount)))}`} flush>
          {spent.length ? (
            <ul className="divide-y divide-line border-t border-line">
              {spent.slice(start * PAGE, (start + 1) * PAGE).map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-4 px-5 py-3">
                  <span className="min-w-0"><span className="block break-words font-semibold">{e.payee}</span><span className="text-sm text-muted">{e.category}, {shortDate(e.date)}</span></span>
                  <span className="whitespace-nowrap font-semibold tabular-nums">{money(e.amount)}</span>
                </li>
              ))}
            </ul>
          ) : <Nothing>No expenses recorded in this period.</Nothing>}
          <Pager page={start} total={spent.length} onPage={setPage} />
        </Panel>
      </div>
      {adding && (
        <Sheet title="Add expense" onClose={() => setAdding(false)}>
          <form
            className="flex flex-1 flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              addExpense({
                payee: String(form.get("payee")).trim(),
                category: form.get("category") as ExpenseCategory,
                amount: Math.round(Number(form.get("amount"))),
                date: String(form.get("date")),
              });
              setAdding(false);
            }}
          >
            <Field label="What was it for?"><input name="payee" required pattern=".*\S.*" title="Enter a short description" maxLength={80} className={input} /></Field>
            <Field label="Category"><select name="category" className={input}>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Amount (UGX)"><input name="amount" type="number" min={1} step={1} required inputMode="numeric" className={input} /></Field>
            <Field label="Date paid"><input name="date" type="date" required defaultValue={TODAY} max={TODAY} className={input} /></Field>
            <button type="submit" className={`${button.primary} mt-auto`}>Add expense</button>
          </form>
        </Sheet>
      )}
    </>
  );
}
