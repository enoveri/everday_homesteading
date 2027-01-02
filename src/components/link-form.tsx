"use client";

import { useActionState } from "react";
import { requestLink } from "@/lib/studio/link-actions";

export function LinkForm() {
  const [state, action, pending] = useActionState(requestLink, {});
  if (state.sent) return <p role="status" className="mt-8 rounded-2xl bg-soft p-5 text-lg">If that address belongs to the team, a link is on its way. It can take a few minutes, so check your spam folder too.</p>;
  return (
    <form action={action} className="mt-8">
      <label htmlFor="email" className="mb-2 block font-bold">Email</label>
      <input id="email" name="email" type="email" required maxLength={200} autoComplete="username" className="h-14 w-full rounded-2xl bg-white px-4 text-base ring-1 ring-[#8b9086]" />
      <p role="alert" className="mt-3 min-h-6 font-semibold text-offer">{state.error}</p>
      <button type="submit" disabled={pending} className="mt-2 h-14 w-full rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-deep disabled:opacity-60">{pending ? "Sending" : "Send me a link"}</button>
    </form>
  );
}
