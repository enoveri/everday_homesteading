import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { sql } from "@/lib/db";
import { accessFor, can, defaultAccess, homeFor, type Permission, type StudioUser } from "./access";
import type { Role } from "./types";
import { SESSION_COOKIE, SHARED, readSession } from "./session";

export type Result = { error?: string };
export const SIGNED_OUT = { error: "You've been signed out. Sign in again to save changes." };
export const NOT_ALLOWED = { error: "Your account can't do that. Ask the CEO if you need it." };
export const FAILED = { error: "That didn't save. Check your connection and try again." };

/** Who is signed in. Read from the database each time, so suspending someone works at once. */
export const currentUser = cache(async (): Promise<StudioUser | null> => {
  const session = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  if (session.id === SHARED) {
    if (sql && (await hasCeo())) return null;
    return { id: SHARED, name: "Shared login", email: "", role: "CEO", access: defaultAccess("CEO"), orderEmails: false, shared: true };
  }
  if (!sql) return null;
  const [row] = await sql`
    select id::text, name, email, role, access as custom, order_emails as "orderEmails" from staff
    where id = ${session.id}::uuid and session_version = ${session.version} and status = 'Active'`;
  if (!row) return null;
  const { custom, ...person } = row;
  return { ...person, access: accessFor(row.role as Role, custom), shared: false } as StudioUser;
});

export async function hasCeo() {
  if (!sql) return false;
  const [row] = await sql`select exists (select 1 from staff where role = 'CEO' and status = 'Active') as yes`;
  return row.yes as boolean;
}

/** For pages: signed-out visitors go to sign-in, and others to a page they can see. */
export async function requirePage(what?: Permission) {
  await connection(); // The session check reads the clock, so it needs a real request.
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  if (what && !can(user.access, what)) redirect(homeFor(user.access));
  return user;
}

type Allowed = { db: NonNullable<typeof sql>; user: StudioUser; error?: undefined };

/** Every studio action gets its database here, so none can skip the sign-in and access checks. */
export async function allow(what?: Permission): Promise<Allowed | { error: string }> {
  const user = await currentUser();
  if (!user || !sql) return SIGNED_OUT;
  if (what && !can(user.access, what)) return NOT_ALLOWED;
  return { db: sql, user };
}

/** This site's address, for links in emails and invitations. */
export async function siteOrigin() {
  const host = (await headers()).get("host") ?? "localhost:3000";
  return `${/^(localhost|127\.)/.test(host) ? "http" : "https"}://${host}`;
}
