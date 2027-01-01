"use client";

import { useState } from "react";
import { sendPaymentRef } from "@/lib/checkout-actions";

export function PaymentRef({ token, sent }: { token: string; sent: string | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ref = String(new FormData(event.currentTarget).get("ref") ?? "");
    setBusy(true);
    const result = await sendPaymentRef(token, ref).catch(() => ({ error: "That didn't send. Check your connection and try again." }));
    setError(result.error ?? "");
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="mt-4">
      <label htmlFor="ref" className="mb-1.5 block font-bold">{sent ? "Transaction ID sent" : "Transaction ID"}</label>
      <div className="flex gap-2">
        <input id="ref" name="ref" required minLength={5} maxLength={40} autoComplete="off" defaultValue={sent ?? ""} className="h-12 min-w-0 flex-1 rounded-2xl bg-white px-4 text-base uppercase ring-1 ring-[#8b9086]" />
        <button type="submit" disabled={busy} className="h-12 rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-deep disabled:opacity-60">{busy ? "Sending" : sent ? "Update" : "Send"}</button>
      </div>
      <p className="mt-2 text-sm text-muted">{sent ? "We'll check it and start packing. You can correct it until then." : "It's in the message you get after paying."}</p>
      <p role="alert" className="font-semibold text-offer">{error}</p>
    </form>
  );
}
