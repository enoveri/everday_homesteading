"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_SECONDS, checkCredentials, createSession, signInReady } from "./session";

export type SignInState = { error: string; email: string };

export async function signIn(_: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (!signInReady()) return { error: "Sign-in isn't set up on this site yet.", email };
  if (!checkCredentials(email, password)) {
    // Slows down guessing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "That email or password isn't right.", email };
  }
  (await cookies()).set(SESSION_COOKIE, createSession(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  redirect("/studio");
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/sign-in");
}
