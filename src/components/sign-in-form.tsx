"use client";

import { useActionState } from "react";
import { signIn } from "@/lib/studio/actions";

const field = "h-14 w-full rounded-2xl bg-white px-4 text-base ring-1 ring-[#8b9086]";

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, { error: "", email: "" });
  return (
    <form action={action} className="mt-8">
      <label htmlFor="email" className="mb-2 block font-bold">Email</label>
      <input key={state.email} id="email" name="email" type="email" required autoComplete="username" defaultValue={state.email} className={field} />
      <label htmlFor="password" className="mb-2 mt-5 block font-bold">Password</label>
      <input id="password" name="password" type="password" required autoComplete="current-password" className={field} />
      <p role="alert" className="mt-3 min-h-6 font-semibold text-offer">{state.error}</p>
      <button type="submit" disabled={pending} className="mt-2 h-14 w-full rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-deep disabled:opacity-60">
        {pending ? "Signing in" : "Sign in"}
      </button>
    </form>
  );
}
