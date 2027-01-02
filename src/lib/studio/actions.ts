"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { FAILED, allow, hasCeo, type Result } from "./guard";
import { checkPassword, hashPassword, inviteHash, passwordProblem } from "./password";
import { SESSION_COOKIE, SESSION_SECONDS, SHARED, checkShared, createSession, signInReady } from "./session";

export type SignInState = { error: string; email: string };

async function startSession(id: string, version: number) {
  (await cookies()).set(SESSION_COOKIE, createSession(id, version), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function signIn(_: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (!signInReady()) return { error: "Sign-in isn't set up on this site yet.", email };
  try {
    // Counted before the password is checked, so many guesses at once can't slip through.
    const [person] = sql
      ? await sql`
          update staff set
            failed = case when locked_until is null then failed + 1 else 1 end,
            locked_until = case when locked_until is null and failed + 1 >= 8 then now() + interval '15 minutes' end
          where email = ${email} and status = 'Active' and (locked_until is null or locked_until < now())
          returning id::text, password_hash, session_version`
      : [];
    const right = await checkPassword(password, person?.password_hash);
    if (person && right) {
      await sql!`update staff set failed = 0, locked_until = null, last_sign_in = now() where id = ${person.id}::uuid`;
      await startSession(person.id, person.session_version);
    } else if (checkShared(email, password) && !(await hasCeo())) {
      await startSession(SHARED, 0);
    } else {
      // Slows down guessing.
      await new Promise((resolve) => setTimeout(resolve, 800));
      return { error: "That email or password isn't right. After several wrong tries, wait 15 minutes.", email };
    }
  } catch (error) {
    console.error("signIn failed", error);
    return { error: "Sign-in isn't working right now. Try again in a moment.", email };
  }
  redirect("/studio");
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/sign-in");
}

/** Used by invite links, for a new person's first password or a forgotten one. */
export async function acceptInvite(token: string, _: Result, form: FormData): Promise<Result> {
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  if (password !== form.get("again")) return { error: "The two passwords are different." };
  if (!sql || !signInReady() || typeof token !== "string") return FAILED;
  // Only asked of someone who signed up themselves; for others this is empty and their name stays.
  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  try {
    const hash = await hashPassword(password);
    const [person] = await sql`
      update staff set password_hash = ${hash}, name = case when role = 'CEO' and status = 'Invited' and ${name} <> '' then ${name} else name end, status = 'Active', session_version = session_version + 1,
        invite_hash = null, invite_expires = null, failed = 0, locked_until = null, last_sign_in = now()
      where invite_hash = ${inviteHash(token)} and invite_expires > now() and status <> 'Suspended'
      returning id::text, session_version`;
    if (!person) return { error: "This link has been used or is out of date. Ask for a new one on the sign-in page." };
    await startSession(person.id, person.session_version);
  } catch (error) {
    console.error("acceptInvite failed", error);
    return FAILED;
  }
  redirect("/studio");
}

export async function changePassword(_: Result & { done?: boolean }, form: FormData): Promise<Result & { done?: boolean }> {
  const access = await allow();
  if (access.error !== undefined) return access;
  const { db, user } = access;
  if (user.shared) return FAILED;
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  try {
    const [row] = await db`select password_hash from staff where id = ${user.id}::uuid`;
    if (!(await checkPassword(String(form.get("current") ?? "").slice(0, 200), row?.password_hash))) return { error: "Your current password isn't right." };
    const hash = await hashPassword(password);
    // A new session version signs out every other device.
    const [saved] = await db`
      update staff set password_hash = ${hash}, session_version = session_version + 1, invite_hash = null, invite_expires = null
      where id = ${user.id}::uuid returning session_version`;
    await startSession(user.id, saved.session_version);
  } catch (error) {
    console.error("changePassword failed", error);
    return FAILED;
  }
  return { done: true };
}

export async function setOrderEmails(on: boolean): Promise<Result> {
  const access = await allow("orders");
  if (access.error !== undefined) return access;
  if (access.user.shared || typeof on !== "boolean") return FAILED;
  try {
    await access.db`update staff set order_emails = ${on} where id = ${access.user.id}::uuid`;
  } catch (error) {
    console.error("setOrderEmails failed", error);
    return FAILED;
  }
  refresh();
  return {};
}
