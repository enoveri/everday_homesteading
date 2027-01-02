import type { Role } from "./types";

/** What each part of the studio allows, and who has it unless the CEO decides otherwise for one person. */
export const ACCESS = {
  overview: { label: "See the overview and analytics", roles: ["CEO", "App Manager", "Accountant"] },
  orders: { label: "See and update orders", roles: ["CEO", "App Manager", "Technical Support", "Customer Support"] },
  refunds: { label: "Refund orders", roles: ["CEO", "App Manager"] },
  stock: { label: "Edit products and stock", roles: ["CEO", "App Manager", "Technical Support", "Stock keeper"] },
  finances: { label: "See finances and add expenses", roles: ["CEO", "Accountant"] },
  customers: { label: "See customers", roles: ["CEO", "App Manager", "Customer Support"] },
  settings: { label: "Change payment numbers, contacts and delivery fees", roles: ["CEO"] },
  team: { label: "Manage the team", roles: ["CEO"] },
} satisfies Record<string, { label: string; roles: Role[] }>;

export type Permission = keyof typeof ACCESS;
export const PERMISSIONS = Object.keys(ACCESS) as Permission[];

/** Managing the team stays with the CEO, so nobody can raise their own access. */
export const GRANTABLE = PERMISSIONS.filter((p) => p !== "team");

export const defaultAccess = (role: Role) => PERMISSIONS.filter((p) => (ACCESS[p].roles as Role[]).includes(role));

/** What a person can really do. custom is null when they have their role's defaults. */
export function accessFor(role: Role, custom: string[] | null) {
  return role === "CEO" || !custom ? defaultAccess(role) : GRANTABLE.filter((p) => custom.includes(p));
}

/** Tidies a chosen list for saving. Null means the same as the role's defaults. */
export function customAccess(role: Role, chosen: unknown) {
  if (role === "CEO" || !Array.isArray(chosen)) return null;
  // Refunds are made from the orders page, so one needs the other.
  const list = GRANTABLE.filter((p) => chosen.includes(p) || (p === "orders" && chosen.includes("refunds")));
  return list.join() === defaultAccess(role).join() ? null : list;
}

/** The server checks this on every page and action. */
export const can = (access: readonly Permission[], what: Permission) => access.includes(what);

const PAGES: [Permission, string][] = [["overview", "/studio"], ["orders", "/studio/orders"], ["stock", "/studio/inventory"], ["customers", "/studio/users"], ["finances", "/studio/finances"], ["settings", "/studio/settings"]];

/** The first page someone lands on. Their own account page is open to everybody. */
export const homeFor = (access: readonly Permission[]) => PAGES.find(([p]) => can(access, p))?.[1] ?? "/studio/account";

export type StudioUser = { id: string; name: string; email: string; role: Role; access: Permission[]; orderEmails: boolean; /** The temporary login from environment variables. */ shared: boolean };
