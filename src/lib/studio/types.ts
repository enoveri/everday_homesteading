import type { Product } from "@/lib/types";

export const ORDER_STATUSES = ["New", "Packing", "Out for delivery", "Delivered", "Cancelled", "Refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENTS = ["MTN MoMo", "Airtel Money", "Card", "Cash on delivery"] as const;
export type Payment = (typeof PAYMENTS)[number];

/** Price and cost are copied onto the line so later price changes don't rewrite history. */
export type OrderLine = { slug: string; name: string; department: string; qty: number; price: number; cost: number };

export type Order = {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  hour: number;
  customerId: string;
  area: string;
  lines: OrderLine[];
  total: number;
  payment: Payment;
  status: OrderStatus;
};

export type StockItem = Product & {
  cost: number;
  stock: number;
  reorderAt: number;
  hidden: boolean;
};

export type Movement = { id: string; date: string; slug: string; name: string; change: number; reason: string };

export const EXPENSE_CATEGORIES = ["Wages", "Rent", "Utilities", "Delivery", "Marketing", "Packaging", "Software", "Other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type Expense = { id: string; date: string; category: ExpenseCategory; payee: string; amount: number };

export type Customer = { id: string; name: string; email: string; area: string; joined: string };

/** Highest first. */
export const ROLES = ["CEO", "App Manager", "Technical Support", "Stock keeper", "Accountant", "Customer Support"] as const;
export type Role = (typeof ROLES)[number];
export type StaffStatus = "Active" | "Invited" | "Suspended";
export type Staff = { id: string; name: string; email: string; role: Role; /** Null means the role's defaults. */ custom: string[] | null; status: StaffStatus; /** YYYY-MM-DD */ lastSignIn: string | null };

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
