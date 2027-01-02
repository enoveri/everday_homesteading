"use client";

import { createPersistedStore } from "./persisted-store";

/**
 * Basket, saved items and links to orders placed without signing in, kept in
 * this browser. Components only use what this file exports.
 */
export type BasketLine = { slug: string; option: string; qty: number };
export type OrderLink = { token: string; id: number; total: number };
type State = { basket: BasketLine[]; saved: string[]; orders: OrderLink[] };

const MAX_QTY = 99;

function isLine(value: unknown): value is BasketLine {
  const line = value as BasketLine;
  return (
    typeof line?.slug === "string" &&
    typeof line.option === "string" &&
    Number.isInteger(line.qty) &&
    line.qty > 0
  );
}

const isOrder = (value: unknown): value is OrderLink => {
  const order = value as OrderLink;
  return typeof order?.token === "string" && Number.isInteger(order.id) && Number.isInteger(order.total);
};

const store = createPersistedStore<State>("homesteading:v1", { basket: [], saved: [], orders: [] }, (value) => {
  const raw = value as Partial<State> | null;
  return {
    basket: Array.isArray(raw?.basket) ? raw.basket.filter(isLine) : [],
    saved: Array.isArray(raw?.saved) ? raw.saved.filter((s) => typeof s === "string") : [],
    orders: Array.isArray(raw?.orders) ? raw.orders.filter(isOrder) : [],
  };
});

export const useShop = store.useStore;

export function setQty(slug: string, option: string, qty: number) {
  const { basket, ...rest } = store.get();
  const next = Math.max(0, Math.min(MAX_QTY, qty));
  const same = (l: BasketLine) => l.slug === slug && l.option === option;
  const lines = basket.some(same)
    ? basket.map((l) => (same(l) ? { ...l, qty: next } : l))
    : [...basket, { slug, option, qty: next }];
  store.set({ ...rest, basket: lines.filter((l) => l.qty > 0) });
}

export function addToBasket(slug: string, option = "", qty = 1) {
  const line = store.get().basket.find((l) => l.slug === slug && l.option === option);
  setQty(slug, option, (line?.qty ?? 0) + qty);
}

export function toggleSaved(slug: string) {
  const state = store.get();
  const { saved } = state;
  store.set({
    ...state,
    saved: saved.includes(slug) ? saved.filter((s) => s !== slug) : [slug, ...saved],
  });
}

/** Empties the basket and remembers the order's link. Null when the customer's account has it. */
export function finishOrder(order: OrderLink | null) {
  const { saved, orders } = store.get();
  store.set({ saved, basket: [], orders: order ? [order, ...orders.filter((o) => o.token !== order.token)].slice(0, 50) : orders });
}