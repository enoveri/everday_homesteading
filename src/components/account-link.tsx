"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { customerSignOut } from "@/lib/customer-actions";
import { nameChanged, readName, subscribeToName } from "@/lib/customer-name";

/** "Sign in", or the customer's name. Read in the browser, so shop pages stay static. */
export function AccountLink() {
  const name = useSyncExternalStore(subscribeToName, readName, () => "");
  return (
    <Link href={name ? "/account" : "/sign-in"} aria-label={name ? `${name}, your account` : undefined} className="grid h-11 place-items-center whitespace-nowrap rounded-full bg-brand px-5 font-bold text-white hover:bg-brand-deep">
      <span className="max-w-28 truncate">{name || "Sign in"}</span>
    </Link>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [state, setState] = useState<"" | "busy" | "failed">("");
  async function leave() {
    setState("busy");
    try {
      await customerSignOut();
    } catch {
      return setState("failed");
    }
    nameChanged();
    router.replace("/");
  }
  return (
    <>
      <button type="button" onClick={leave} disabled={state === "busy"} className="h-12 rounded-full px-6 font-bold ring-1 ring-ink hover:bg-soft disabled:opacity-60">Sign out</button>
      {state === "failed" && <p role="alert" className="mt-2 font-semibold text-offer">That didn&apos;t work. Check your connection and try again.</p>}
    </>
  );
}
