"use client";

import { createPersistedStore } from "./persisted-store";

/**
 * Basket and saved items, kept in localStorage while the site is UI-only.
 * When Neon is connected, swap the functions below for server actions; the
 * components only use what this file exports.
 */
export type BasketLine = { slug: string; option: string; qty: number };
type State = { basket: BasketLine[]; saved: string[] };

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

const store = createPersistedStore<State>("homesteading:v1", { basket: [], saved: [] }, (value) => {
  const raw = value as Partial<State> | null;
  return {
    basket: Array.isArray(raw?.basket) ? raw.basket.filter(isLine) : [],
    saved: Array.isArray(raw?.saved) ? raw.saved.filter((s) => typeof s === "string") : [],
  };
});

export const useShop = store.useStore;

export function setQty(slug: string, option: string, qty: number) {
  const { basket, saved } = store.get();
  const next = Math.max(0, Math.min(MAX_QTY, qty));
  const same = (l: BasketLine) => l.slug === slug && l.option === option;
  const lines = basket.some(same)
    ? basket.map((l) => (same(l) ? { ...l, qty: next } : l))
    : [...basket, { slug, option, qty: next }];
  store.set({ saved, basket: lines.filter((l) => l.qty > 0) });
}

export function addToBasket(slug: string, option = "", qty = 1) {
  const line = store.get().basket.find((l) => l.slug === slug && l.option === option);
  setQty(slug, option, (line?.qty ?? 0) + qty);
}

export function toggleSaved(slug: string) {
  const { basket, saved } = store.get();
  store.set({
    basket,
    saved: saved.includes(slug) ? saved.filter((s) => s !== slug) : [slug, ...saved],
  });
}