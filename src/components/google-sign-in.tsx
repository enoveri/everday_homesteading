"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { customerSignIn } from "@/lib/customer-actions";
import { nameChanged, readName } from "@/lib/customer-name";
import { loadGoogle } from "@/lib/google";

const FAILED = "Google sign-in didn't work. Please try again.";

async function finish(credential: string) {
  const { error } = await customerSignIn(credential).catch(() => ({ error: FAILED }));
  if (!error) nameChanged();
  return error ?? "";
}

/** Google's own button, for the sign-in page. */
export function GoogleButton({ clientId }: { clientId: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [message, setMessage] = useState("");
  useEffect(() => {
    let here = true;
    loadGoogle(clientId, async (credential) => {
      setMessage("Signing you in…");
      const error = await finish(credential);
      if (error) return setMessage(error);
      // Only ever one of these two places, so a link can't send people elsewhere.
      router.replace(new URLSearchParams(location.search).get("next") === "checkout" ? "/checkout" : "/account");
    }).then(
      (google) => {
        if (here && holder.current) google.renderButton(holder.current, { theme: "outline", size: "large", shape: "pill", text: "continue_with", width: Math.min(360, holder.current.clientWidth) });
      },
      () => here && setMessage("Google sign-in didn't load. Check your connection and refresh the page."),
    );
    return () => {
      here = false;
    };
  }, [clientId, router]);
  return (
    <>
      <div ref={holder} className="min-h-11" />
      <p role="status" className="mt-2 min-h-6 font-semibold">{message}</p>
    </>
  );
}

// Order and invite links are private keys, so Google's script stays off those pages.
const QUIET = /^\/(sign-in|account|checkout|orders|join)(\/|$)/;
let prompted = false;

/** Offers One Tap once per visit to shoppers who aren't signed in. */
export function OneTap({ clientId }: { clientId: string }) {
  const quiet = QUIET.test(usePathname());
  const [error, setError] = useState("");
  useEffect(() => {
    if (quiet) return window.google?.accounts.id.cancel();
    if (readName()) return;
    // Waits a moment, so the page itself loads first.
    const timer = setTimeout(() => {
      loadGoogle(clientId, async (credential) => setError(await finish(credential))).then(
        (google) => {
          if (prompted || QUIET.test(location.pathname)) return;
          prompted = true;
          google.prompt();
        },
        () => {}, // The sign-in page is still there if Google can't be reached.
      );
    }, 1500);
    return () => clearTimeout(timer);
  }, [clientId, quiet]);
  if (!error || quiet) return null;
  return <p role="alert" className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-2xl bg-ink px-5 py-3 text-center font-semibold text-white md:bottom-6">{error}</p>;
}
