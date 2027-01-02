"use client";

import { useActionState } from "react";
import { acceptInvite } from "@/lib/studio/actions";

const field = "h-14 w-full rounded-2xl bg-white px-4 text-base ring-1 ring-[#8b9086]";

export function JoinForm({ token, email, askName }: { token: string; email: string; askName: boolean }) {
  const [state, action, pending] = useActionState(acceptInvite.bind(null, token), {});
  return (
    <form action={action} className="mt-8">
      <input type="email" name="email" value={email} readOnly autoComplete="username" className="sr-only" tabIndex={-1} aria-hidden="true" />
      {askName && (
        <>
          <label htmlFor="name" className="mb-2 block font-bold">Your name</label>
          <input id="name" name="name" required maxLength={80} pattern=".*\S.*" title="Enter your name" autoComplete="name" className={`${field} mb-5`} />
        </>
      )}
      <label htmlFor="password" className="mb-2 block font-bold">New password <span className="ml-1 font-normal text-muted">At least 10 characters</span></label>
      <input id="password" name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" className={field} />
      <label htmlFor="again" className="mb-2 mt-5 block font-bold">Type it again</label>
      <input id="again" name="again" type="password" required minLength={10} maxLength={200} autoComplete="new-password" className={field} />
      <p role="alert" className="mt-3 min-h-6 font-semibold text-offer">{state.error}</p>
      <button type="submit" disabled={pending} className="mt-2 h-14 w-full rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-deep disabled:opacity-60">{pending ? "Saving" : "Save and sign in"}</button>
    </form>
  );
}
