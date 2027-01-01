import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { SESSION_COOKIE, validSession } from "./session";

export type Result = { error?: string };
export const SIGNED_OUT = { error: "You've been signed out. Sign in again to save changes." };
export const FAILED = { error: "That didn't save. Check your connection and try again." };

/** Every studio action gets its database here, so none can skip the session check. */
export async function studioDatabase() {
  return validSession((await cookies()).get(SESSION_COOKIE)?.value) ? sql : null;
}
