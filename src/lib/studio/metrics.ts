import { TODAY, addDays, eachDay } from "./dates";
import type { Expense, Order, Range } from "./types";

export type Period = { from: string; to: string };

export function periods(range: Range): { now: Period; before: Period } {
  const from = addDays(TODAY, -(range - 1));
  return {
    now: { from, to: TODAY },
    before: { from: addDays(from, -range), to: addDays(from, -1) },
  };
}

export const within = <T extends { date: string }>(rows: T[], { from, to }: Period) =>
  rows.filter((row) => row.date >= from && row.date <= to);

/** Cancelled and refunded orders never count as sales. */
export const isSale = (order: Order) => order.status !== "Cancelled" && order.status !== "Refunded";

export const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

export function summarise(orders: Order[], expenses: Expense[], period: Period) {
  const all = within(orders, period);
  const sales = all.filter(isSale);
  const revenue = sum(sales.map((o) => o.total));
  const cost = sum(sales.flatMap((o) => o.lines.map((l) => l.cost * l.qty)));
  const spending = sum(within(expenses, period).map((e) => e.amount));
  const refunds = sum(all.filter((o) => o.status === "Refunded").map((o) => o.total));
  return {
    sales,
    revenue,
    cost,
    spending,
    refunds,
    orders: sales.length,
    basket: sales.length ? Math.round(revenue / sales.length) : 0,
    gross: revenue - cost,
    net: revenue - cost - spending,
  };
}

export function totalBy<T>(rows: T[], key: (row: T) => string, value: (row: T) => number) {
  const totals = new Map<string, number>();
  for (const row of rows) totals.set(key(row), (totals.get(key(row)) ?? 0) + value(row));
  return totals;
}

export function dailyRevenue(orders: Order[], period: Period) {
  const byDay = totalBy(within(orders, period).filter(isSale), (o) => o.date, (o) => o.total);
  return eachDay(period.from, period.to).map((date) => ({ date, value: byDay.get(date) ?? 0 }));
}

export const ranked = (totals: Map<string, number>) =>
  [...totals].map(([key, value]) => ({ key, value })).sort((a, b) => b.value - a.value);

/** Change against the previous period, or null when there is nothing to compare. */
export const change = (now: number, before: number) => (before > 0 ? (now - before) / before : null);
