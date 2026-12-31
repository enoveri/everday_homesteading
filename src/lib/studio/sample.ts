import { products } from "@/lib/catalogue";
import type { DepartmentSlug } from "@/lib/types";
import { TODAY, addDays, eachDay, weekday } from "./dates";
import type { Customer, Expense, ExpenseCategory, Movement, Order, OrderStatus, Payment, Staff, StockItem } from "./types";

/**
 * Invented trading history for the design phase: 180 days of orders built
 * from a fixed seed, so server and browser always produce the same figures.
 */
const DAYS = 180;
const START = addDays(TODAY, -(DAYS - 1));

function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = seeded(2026);
const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));

function pickWeighted<T>(items: readonly T[], weights: number[]): T {
  let roll = random() * weights.reduce((sum, w) => sum + w, 0);
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

const COST_SHARE: Record<DepartmentSlug, number> = {
  beauty: 0.58,
  kitchen: 0.6,
  home: 0.62,
  fashion: 0.52,
  "shoes-bags": 0.55,
  electronics: 0.8,
  sports: 0.6,
};

export const sampleStock: StockItem[] = products.map((p) => {
  const everyday = p.price < 50_000;
  const reorderAt = everyday ? between(15, 40) : p.price < 500_000 ? between(5, 12) : between(2, 4);
  const roll = random();
  const stock =
    roll < 0.04 ? 0 : roll < 0.14 ? between(1, reorderAt) : reorderAt + between(3, everyday ? 160 : 24);
  return {
    ...p,
    cost: Math.round((p.price * COST_SHARE[p.department]) / 100) * 100,
    stock,
    reorderAt,
    hidden: false,
  };
});

const FIRST = ["Amina", "Brian", "Carol", "Daniel", "Esther", "Farouk", "Grace", "Henry", "Irene", "Joel", "Kevin", "Lydia", "Moses", "Naomi", "Oscar", "Patricia", "Ronald", "Sarah", "Timothy", "Winnie"];
const LAST = ["Achieng", "Byaruhanga", "Kato", "Lubega", "Mugisha", "Nakato", "Nansubuga", "Ochieng", "Okello", "Ssempala", "Tumusiime", "Wasswa", "Namara"];
const AREAS = ["Ntinda", "Kololo", "Muyenga", "Bukoto", "Naalya", "Kira", "Entebbe", "Najjera"];
const AREA_WEIGHTS = [22, 14, 13, 13, 12, 11, 8, 7];

export const sampleCustomers: Customer[] = [];

function addCustomer(joined: string) {
  const n = sampleCustomers.length;
  // 20 first names and 13 surnames share no factor, so pairs repeat only after 260.
  const first = FIRST[n % FIRST.length];
  const last = LAST[n % LAST.length];
  const customer: Customer = {
    id: `C-${1001 + n}`,
    name: `${first} ${last}`,
    email: `${first}.${last}${n >= 260 ? n : ""}@example.com`.toLowerCase(),
    area: pickWeighted(AREAS, AREA_WEIGHTS),
    joined,
  };
  sampleCustomers.push(customer);
  return customer;
}
for (let i = 0; i < 60; i++) addCustomer(addDays(START, -between(1, 240)));

// Cheap everyday items sell far more often than sofas and laptops.
const demand = sampleStock.map((p) => Math.min(6, Math.max(0.012, 45_000 / p.price)) * (p.was ? 1.35 : 1));
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const HOUR_WEIGHTS = [1, 0, 0, 0, 0, 1, 3, 6, 9, 10, 11, 12, 13, 11, 9, 9, 11, 15, 19, 20, 17, 12, 7, 3];

function statusFor(date: string): OrderStatus {
  const roll = random();
  if (date === TODAY) return roll < 0.55 ? "New" : roll < 0.85 ? "Packing" : "Out for delivery";
  if (date === addDays(TODAY, -1)) return roll < 0.25 ? "Packing" : roll < 0.7 ? "Out for delivery" : "Delivered";
  return roll < 0.03 ? "Cancelled" : roll < 0.055 ? "Refunded" : "Delivered";
}

export type DayTraffic = { date: string; visits: number; baskets: number; checkouts: number };
export const sampleOrders: Order[] = [];
export const sampleTraffic: DayTraffic[] = [];

eachDay(START, TODAY).forEach((date, i) => {
  const weekend = [0, 5, 6].includes(weekday(date)) ? 1.3 : 1;
  const christmas = date >= "2026-12-12" && date <= "2026-12-24" ? 1.4 : 1;
  const size = Math.round((9 + (i / DAYS) * 7) * weekend * christmas * (0.8 + random() * 0.4));
  for (let n = 0; n < size; n++) {
    const customer =
      random() < 0.13 ? addCustomer(date) : sampleCustomers[between(0, sampleCustomers.length - 1)];
    const chosen = new Set<StockItem>();
    const want = between(1, 6);
    while (chosen.size < want) chosen.add(pickWeighted(sampleStock, demand));
    const lines = [...chosen].map((p) => ({
      slug: p.slug,
      name: p.name,
      department: p.department,
      price: p.price,
      cost: p.cost,
      qty: p.price < 30_000 ? between(1, 4) : 1,
    }));
    sampleOrders.push({
      id: "",
      date,
      hour: pickWeighted(HOURS, HOUR_WEIGHTS),
      customerId: customer.id,
      area: customer.area,
      lines,
      total: lines.reduce((sum, l) => sum + l.price * l.qty, 0),
      payment: pickWeighted<Payment>(["MTN MoMo", "Airtel Money", "Card", "Cash on delivery"], [46, 22, 14, 18]),
      status: statusFor(date),
    });
  }
  const checkouts = Math.round(size * (1.2 + random() * 0.25));
  const baskets = Math.round(checkouts * (1.6 + random() * 0.5));
  sampleTraffic.push({ date, checkouts, baskets, visits: Math.round(baskets * (4.5 + random() * 1.8)) });
});
// Newest first, numbered in the order they were placed.
sampleOrders
  .sort((a, b) => a.date.localeCompare(b.date) || a.hour - b.hour)
  .forEach((order, i) => {
    order.id = `EH-${10001 + i}`;
  });
sampleOrders.reverse();

export const sampleExpenses: Expense[] = [];

const spend = (date: string, category: ExpenseCategory, payee: string, amount: number) =>
  sampleExpenses.push({ id: `X-${sampleExpenses.length + 1}`, date, category, payee, amount });

for (const date of eachDay(START, TODAY)) {
  const day = date.slice(8);
  if (day === "01") {
    spend(date, "Rent", "Shop and storeroom", 3_200_000);
    spend(date, "Software", "Hosting and tools", 260_000);
  }
  if (day === "05") spend(date, "Utilities", "Electricity and water", between(62, 84) * 10_000);
  if (day === "12") spend(date, "Packaging", "Bags and boxes", between(35, 55) * 10_000);
  if (day === "28") spend(date, "Wages", "Staff payroll", 7_800_000);
  if (weekday(date) === 1) {
    spend(date, "Delivery", "Rider fuel and fees", between(32, 52) * 10_000);
    spend(date, "Marketing", "Social media ads", between(15, 35) * 10_000);
  }
}
sampleExpenses.reverse();

export const sampleStaff: Staff[] = [
  { id: "S-1", name: "Store owner", email: "owner@example.com", role: "Owner", status: "Active" },
  { id: "S-2", name: "Joan Namuli", email: "joan@example.com", role: "Manager", status: "Active" },
  { id: "S-3", name: "Peter Mukasa", email: "peter@example.com", role: "Stock keeper", status: "Active" },
  { id: "S-4", name: "Ruth Akello", email: "ruth@example.com", role: "Accountant", status: "Active" },
  { id: "S-5", name: "Samuel Odongo", email: "samuel@example.com", role: "Support", status: "Invited" },
];

export const sampleMovements: Movement[] = sampleStock
  .filter((p) => p.stock > p.reorderAt)
  .slice(0, 12)
  .map((p, i) => ({
    id: `M-${i + 1}`,
    date: addDays(TODAY, -Math.floor(i / 3) - 1),
    slug: p.slug,
    name: p.name,
    change: Math.min(p.stock, 10 + i * 3),
    reason: "Delivery received",
  }));
