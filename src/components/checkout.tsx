"use client";

import { ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { placeOrder } from "@/lib/checkout-actions";
import { money } from "@/lib/format";
import { PAY_METHODS, deliveryText, type PayMethod } from "@/lib/orders";
import { feeFor, type DeliveryArea } from "@/lib/settings";
import { finishOrder, useShop } from "@/lib/shop-store";
import type { Product } from "@/lib/types";
import { describe } from "./basket-view";
import { EmptyState } from "./empty-state";

const field = "w-full rounded-2xl bg-white px-4 text-base ring-1 ring-[#8b9086]";
const ELSEWHERE = "elsewhere";
const HINTS: Record<PayMethod, string> = {
  "MTN MoMo": "Pay from your MTN line after you place the order.",
  "Airtel Money": "Pay from your Airtel line after you place the order.",
  "Cash on delivery": "Pay the rider when your order arrives.",
};

function Labelled({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-bold">{label}{hint && <span className="ml-2 font-normal text-muted">{hint}</span>}</span>
      {children}
    </label>
  );
}

type Details = { name: string; phone: string; area: string; address: string };

export function Checkout({ products, areas, details, canSignIn }: { products: Product[]; areas: DeliveryArea[]; details: Details | null; canSignIn: boolean }) {
  const { basket } = useShop();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const known = areas.some((a) => a.name === details?.area);
  const [chosen, setChosen] = useState(known ? details!.area : details?.area ? ELSEWHERE : "");
  const [typed, setTyped] = useState(known ? "" : details?.area ?? "");
  const attempt = useRef({ basket: "", id: "" });
  const lines = basket.flatMap((line) => {
    const product = products.find((p) => p.slug === line.slug);
    return product ? [{ ...line, product }] : [];
  });

  if (busy && !lines.length) return <p role="status" className="wrap py-24 text-center text-lg">Opening your order…</p>;
  if (!lines.length) {
    return <EmptyState Icon={ShoppingBasket} title="Your basket is empty" text="Add something to your basket, then come back to check out." href="/departments" cta="Start shopping" />;
  }
  const total = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  const typing = !areas.length || chosen === ELSEWHERE;
  const area = typing ? typed : chosen;
  const delivery = feeFor(areas, area);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "");
    const wanted = lines.map(({ slug, option, qty }) => ({ slug, option, qty }));
    // Trying again with the same basket reuses the ID, so it can't be ordered twice.
    const key = JSON.stringify([wanted, area, delivery]);
    if (attempt.current.basket !== key) attempt.current = { basket: key, id: crypto.randomUUID() };
    setBusy(true);
    setError("");
    const result = await placeOrder({
      requestId: attempt.current.id,
      name: value("name"),
      phone: value("phone"),
      area,
      address: value("address"),
      note: value("note"),
      payment: value("payment") as PayMethod,
      lines: wanted,
      total,
      delivery,
    }).catch(() => ({ error: "Your order didn't go through. Check your connection and try again." }));
    if (result.error !== undefined) {
      setError(result.error);
      setBusy(false);
      return;
    }
    finishOrder(result.inAccount ? null : { token: result.token, id: result.id, total: total + (delivery ?? 0) });
    router.replace(`/orders/${result.token}`);
  }

  return (
    <form onSubmit={submit} className="wrap grid items-start gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-extrabold tracking-[-0.04em]">Checkout</h1>
        {canSignIn && <p className="mt-2 text-muted"><Link href="/sign-in?next=checkout" className="font-semibold text-brand underline underline-offset-4">Sign in</Link> to keep this order in your account, or carry on without one.</p>}
        <section className="mt-8 space-y-5">
          <h2 className="text-2xl font-extrabold tracking-tight">Where should we deliver?</h2>
          <Labelled label="Full name"><input name="name" required minLength={2} maxLength={80} autoComplete="name" defaultValue={details?.name} className={`${field} h-14`} /></Labelled>
          <Labelled label="Phone" hint="We'll call to confirm"><input name="phone" type="tel" required maxLength={30} autoComplete="tel" defaultValue={details?.phone} placeholder="0772 123 456" className={`${field} h-14`} /></Labelled>
          {areas.length > 0 && (
            <Labelled label="Delivery location">
              <select required value={chosen} onChange={(e) => setChosen(e.target.value)} className={`${field} h-14`}>
                <option value="" disabled>Choose a location</option>
                {areas.map((a) => <option key={a.name} value={a.name}>{a.name}, {a.fee ? money(a.fee) : "free"}</option>)}
                <option value={ELSEWHERE}>Somewhere else</option>
              </select>
            </Labelled>
          )}
          {typing && <Labelled label="Area or town" hint={areas.length ? "We'll agree the delivery fee by phone" : undefined}><input required minLength={2} maxLength={60} autoComplete="address-level2" value={typed} onChange={(e) => setTyped(e.target.value)} className={`${field} h-14`} /></Labelled>}
          <Labelled label="Directions"><textarea name="address" required minLength={4} maxLength={300} rows={3} autoComplete="street-address" defaultValue={details?.address} placeholder="Street, building and a nearby landmark" className={`${field} py-3`} /></Labelled>
          <Labelled label="Note" hint="Optional"><input name="note" maxLength={300} className={`${field} h-14`} /></Labelled>
        </section>
        <fieldset className="mt-10">
          <legend className="text-2xl font-extrabold tracking-tight">How will you pay?</legend>
          <div className="mt-4 space-y-3">
            {PAY_METHODS.map((method) => (
              <label key={method} className="flex cursor-pointer items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-line has-checked:ring-2 has-checked:ring-ink">
                <input type="radio" name="payment" value={method} required className="size-5 flex-none accent-brand" />
                <span><span className="block font-bold">{method}</span><span className="text-sm text-muted">{HINTS[method]}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <aside aria-label="Order summary" className="rounded-[28px] bg-soft p-6 lg:sticky lg:top-24">
        <ul className="space-y-3">
          {lines.map(({ product, option, qty }) => (
            <li key={product.slug + option} className="flex justify-between gap-4">
              <span>{qty} × {product.name}<span className="block text-sm text-muted">{describe(product, option)}</span></span>
              <span className="whitespace-nowrap font-semibold">{money(product.price * qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-4">
          <div className="flex justify-between gap-4 text-muted"><dt>Delivery</dt><dd aria-live="polite">{area.trim() || !areas.length ? deliveryText(delivery) : "Choose a location"}</dd></div>
          <div className="flex justify-between text-2xl font-extrabold tracking-tight"><dt>Total</dt><dd>{money(total + (delivery ?? 0))}</dd></div>
        </dl>
        <button type="submit" disabled={busy} className="mt-6 h-14 w-full rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-deep disabled:opacity-60">{busy ? "Placing your order" : "Place order"}</button>
        <p role="alert" className="mt-3 text-center font-semibold text-offer">{error}</p>
        <Link href="/basket" className="mt-2 block text-center font-semibold underline-offset-4 hover:underline">Change basket</Link>
      </aside>
    </form>
  );
}
