import { money } from "./format";
import type { OrderStatus } from "./studio/types";

export const PAY_METHODS = ["MTN MoMo", "Airtel Money", "Cash on delivery"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];

export type PlacedLine = { slug: string; name: string; department: string; option: string; qty: number; price: number };

/** What the customer sees on their order page. */
export type PlacedOrder = {
  id: number;
  date: string;
  time: string;
  name: string;
  area: string;
  payment: PayMethod;
  status: OrderStatus;
  /** Without delivery. */
  total: number;
  /** Null means the fee is agreed by phone. */
  delivery: number | null;
  paid: boolean;
  paymentRef: string | null;
  lines: PlacedLine[];
};

/** A line in the signed-in customer's list. The total includes delivery. */
export type MyOrder = { id: number; token: string; status: OrderStatus; total: number; date: string };

/** What the studio sees. */
export type LiveOrder = PlacedOrder & { phone: string; address: string; note: string };

export type CheckoutInput = {
  /** Made once per attempt, so a retry can't create a second order. */
  requestId: string;
  name: string;
  phone: string;
  area: string;
  address: string;
  note: string;
  payment: PayMethod;
  lines: { slug: string; option: string; qty: number }[];
  /** The total and delivery fee the shopper saw. */
  total: number;
  delivery: number | null;
};

export const amountDue = (o: { total: number; delivery: number | null }) => o.total + (o.delivery ?? 0);

export const deliveryText = (fee: number | null) => (fee === null ? "Agreed when we call" : fee === 0 ? "Free" : money(fee));

export const orderNumber = (id: number) => `EH-${id}`;

/** "0772 123 456" or "+256772123456" becomes "+256772123456"; null if it isn't a Ugandan mobile number. */
export function ugandanMobile(text: string) {
  const match = /^(?:\+?256|0)?(7\d{8})$/.exec(text.replace(/[\s()-]/g, ""));
  return match ? `+256${match[1]}` : null;
}

export function paymentState(o: Pick<PlacedOrder, "paid" | "payment" | "paymentRef">) {
  if (o.paid) return "Paid";
  if (o.payment === "Cash on delivery") return "Cash due";
  return o.paymentRef ? "Check payment" : "Not paid";
}

/** The steps an order may take. Anything else is refused by the server. */
export const ORDER_STEPS: Record<OrderStatus, OrderStatus[]> = {
  New: ["Packing", "Cancelled"],
  Packing: ["Out for delivery", "Cancelled"],
  "Out for delivery": ["Delivered", "Cancelled"],
  Delivered: ["Refunded"],
  Cancelled: [],
  Refunded: [],
};
