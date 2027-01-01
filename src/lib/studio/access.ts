import type { Role } from "./types";

/** What each role can do. The server checks this on every page and action. */
export const ACCESS = {
  overview: { label: "See the overview and analytics", roles: ["Owner", "Manager", "Accountant"] },
  orders: { label: "See and update orders", roles: ["Owner", "Manager", "Support"] },
  refunds: { label: "Refund orders", roles: ["Owner", "Manager"] },
  stock: { label: "Edit products and stock", roles: ["Owner", "Manager", "Stock keeper"] },
  finances: { label: "See finances and add expenses", roles: ["Owner", "Accountant"] },
  customers: { label: "See customers", roles: ["Owner", "Manager", "Support"] },
  settings: { label: "Change payment numbers, contacts and delivery fees", roles: ["Owner"] },
  team: { label: "Manage the team", roles: ["Owner"] },
} satisfies Record<string, { label: string; roles: Role[] }>;

export type Permission = keyof typeof ACCESS;

export const can = (role: Role, what: Permission) => (ACCESS[what].roles as Role[]).includes(role);

/** The first page each role lands on. */
export const homeFor = (role: Role) => (can(role, "overview") ? "/studio" : can(role, "orders") ? "/studio/orders" : "/studio/inventory");

export type StudioUser = { id: string; name: string; email: string; role: Role; orderEmails: boolean; /** The temporary login from environment variables. */ shared: boolean };
