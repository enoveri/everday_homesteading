"use client";

import { createPersistedStore } from "@/lib/persisted-store";
import { TODAY } from "./dates";
import { sampleCustomers, sampleExpenses, sampleMovements, sampleOrders, sampleStaff, sampleStock } from "./sample";
import type { Customer, Expense, Movement, Order, OrderStatus, Range, Staff, StockItem } from "./types";
import { ORDER_STATUSES, RANGES } from "./types";

/**
 * The studio shows sample records plus the changes made in this browser.
 * Only the changes are stored. When Neon is connected, each function below
 * becomes a server action that checks the signed-in user's role.
 */
type Edits = {
  range: Range;
  stock: Record<string, Partial<StockItem>>;
  added: StockItem[];
  orders: Record<string, OrderStatus>;
  expenses: Expense[];
  staff: Staff[] | null;
  movements: Movement[];
};

const EMPTY: Edits = { range: 30, stock: {}, added: [], orders: {}, expenses: [], staff: null, movements: [] };

const record = <T,>(value: unknown) =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, T>) : {};
const array = <T,>(value: unknown) => (Array.isArray(value) ? (value as T[]) : []);

const store = createPersistedStore<Edits>("homesteading-studio:v1", EMPTY, (value) => {
  const raw = record<unknown>(value);
  return {
    range: RANGES.find((r) => r === raw.range) ?? 30,
    stock: record(raw.stock),
    added: array(raw.added),
    orders: Object.fromEntries(
      Object.entries(record<OrderStatus>(raw.orders)).filter(([, s]) => ORDER_STATUSES.includes(s)),
    ),
    expenses: array(raw.expenses),
    staff: Array.isArray(raw.staff) ? raw.staff : null,
    movements: array(raw.movements),
  };
});

export type StudioData = {
  range: Range;
  products: StockItem[];
  orders: Order[];
  expenses: Expense[];
  staff: Staff[];
  movements: Movement[];
  customers: Customer[];
  /** True once anything differs from the sample records. */
  changed: boolean;
};

const cache = new WeakMap<Edits, StudioData>();

function merge(edits: Edits): StudioData {
  const hit = cache.get(edits);
  if (hit) return hit;
  const data: StudioData = {
    range: edits.range,
    products: [...edits.added, ...sampleStock].map((p) =>
      edits.stock[p.slug] ? { ...p, ...edits.stock[p.slug] } : p,
    ),
    orders: sampleOrders.map((o) => (edits.orders[o.id] ? { ...o, status: edits.orders[o.id] } : o)),
    expenses: [...edits.expenses, ...sampleExpenses].sort((a, b) => b.date.localeCompare(a.date)),
    staff: edits.staff ?? sampleStaff,
    movements: [...edits.movements, ...sampleMovements],
    customers: sampleCustomers,
    changed: JSON.stringify({ ...edits, range: EMPTY.range }) !== JSON.stringify(EMPTY),
  };
  cache.set(edits, data);
  return data;
}

/** Components use useStudio() from live.tsx, which adds the real inventory. */
export const useSample = () => merge(store.useStore());
const current = () => merge(store.get());
const patch = (change: Partial<Edits>) => store.set({ ...store.get(), ...change });

export const setRange = (range: Range) => patch({ range });
export const resetStudio = () => store.set({ ...EMPTY, range: store.get().range });

function moveStock(changes: { slug: string; change: number }[], reason: string) {
  const edits = store.get();
  const stock = { ...edits.stock };
  const log: Movement[] = [];
  for (const { slug, change } of changes) {
    const product = current().products.find((p) => p.slug === slug);
    if (!product) continue;
    const next = Math.max(0, product.stock + change);
    if (next === product.stock) continue;
    stock[slug] = { ...stock[slug], stock: next };
    log.push({
      id: `E-${edits.movements.length + log.length + 1}`,
      date: TODAY,
      slug,
      name: product.name,
      change: next - product.stock,
      reason,
    });
  }
  patch({ stock, movements: [...log.reverse(), ...edits.movements] });
}

export const adjustStock = (slug: string, change: number, reason: string) =>
  moveStock([{ slug, change }], reason);

export type ProductDraft = Omit<StockItem, "slug" | "rating" | "ratings">;

export function saveProduct(slug: string | null, draft: ProductDraft) {
  const edits = store.get();
  if (slug) {
    const before = current().products.find((p) => p.slug === slug);
    const { stock, ...rest } = draft;
    // JSON drops undefined, so a cleared offer price is stored as 0.
    patch({
      stock: { ...edits.stock, [slug]: { ...edits.stock[slug], ...rest, was: rest.was ?? 0 } },
    });
    if (before && stock !== before.stock) adjustStock(slug, stock - before.stock, "Stock count");
    return;
  }
  const base = draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "product";
  const taken = new Set(current().products.map((p) => p.slug));
  let unique = base;
  for (let n = 2; taken.has(unique); n++) unique = `${base}-${n}`;
  patch({ added: [{ ...draft, slug: unique, rating: 0, ratings: 0 }, ...edits.added] });
}

export function setOrderStatus(order: Order, status: OrderStatus) {
  patch({ orders: { ...store.get().orders, [order.id]: status } });
  if (status === "Cancelled") {
    moveStock(order.lines.map((l) => ({ slug: l.slug, change: l.qty })), `Order ${order.id} cancelled`);
  }
}

export function addExpense(expense: Omit<Expense, "id">) {
  const { expenses } = store.get();
  patch({ expenses: [{ ...expense, id: `XE-${expenses.length + 1}` }, ...expenses] });
}

export const saveStaff = (staff: Staff[]) => patch({ staff });
