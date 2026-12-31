"use client";

import { ShoppingBasket, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/format";
import { setQty, useShop } from "@/lib/shop-store";
import type { Product } from "@/lib/types";
import { Stepper } from "./basket-controls";
import { EmptyState } from "./empty-state";

/** "Colour Blue, Size M". Lines saved before an option was added show as they are. */
function describe(product: Product, option: string) {
  if (!option) return product.unit;
  const values = option.split(" / ");
  const names = product.options?.map((o) => o.name) ?? [];
  return names.length === values.length ? values.map((v, i) => `${names[i]} ${v}`).join(", ") : option;
}

export function BasketView({ products }: { products: Product[] }) {
  const { basket } = useShop();
  const [notice, setNotice] = useState(false);
  const lines = basket.flatMap((line) => {
    const product = products.find((p) => p.slug === line.slug);
    return product ? [{ ...line, product }] : [];
  });

  if (!lines.length) {
    return <EmptyState Icon={ShoppingBasket} title="Your basket is empty" text="Add homeware, gadgets or anything in between and it will wait for you here." href="/departments" cta="Start shopping" />;
  }

  const full = lines.reduce((sum, l) => sum + (l.product.was ?? l.product.price) * l.qty, 0);
  const total = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  const items = lines.reduce((sum, l) => sum + l.qty, 0);

  return (
    <div className="wrap grid items-start gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section>
        <h1 className="text-4xl font-extrabold tracking-[-0.04em]">Basket</h1>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {lines.map(({ product, option, qty }) => (
            <li key={product.slug + option} className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 py-4 sm:grid-cols-[104px_minmax(0,1fr)_auto]">
              <Link href={`/products/${product.slug}`} className="relative aspect-square overflow-hidden rounded-2xl bg-white ring-1 ring-line">
                <Image src={product.images[0]} alt={product.name} fill sizes="104px" className="object-contain p-2" />
              </Link>
              <div>
                <Link href={`/products/${product.slug}`} className="font-semibold leading-snug hover:underline">{product.name}</Link>
                <p className="text-sm text-muted">{describe(product, option)}</p>
                {product.soldOut && <p className="text-sm font-bold text-offer">Sold out for now</p>}
                <p className="mt-1 font-bold">{money(product.price * qty)}</p>
                {qty > 1 && <p className="text-sm text-muted">{money(product.price)} each</p>}
              </div>
              <div className="col-start-2 flex items-center gap-1 sm:col-start-3">
                <Stepper slug={product.slug} option={option} qty={qty} name={product.name} className="w-32" />
                <button type="button" aria-label={`Remove ${product.name}`} onClick={() => setQty(product.slug, option, 0)} className="grid size-11 place-items-center rounded-full text-muted hover:bg-soft hover:text-offer">
                  <Trash2 className="size-5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <aside aria-label="Order summary" className="rounded-[28px] bg-soft p-6 lg:sticky lg:top-24">
        <dl className="space-y-2">
          <div className="flex justify-between"><dt>{items === 1 ? "1 item" : `${items} items`}</dt><dd>{money(full)}</dd></div>
          {full > total && <div className="flex justify-between font-semibold text-offer"><dt>Offer savings</dt><dd>−{money(full - total)}</dd></div>}
          <div className="flex justify-between text-muted"><dt>Delivery</dt><dd>Worked out at checkout</dd></div>
          <div className="flex justify-between border-t border-line pt-4 text-2xl font-extrabold tracking-tight"><dt>Total</dt><dd>{money(total)}</dd></div>
        </dl>
        <button type="button" onClick={() => setNotice(true)} className="mt-6 h-14 w-full rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-deep">Checkout</button>
        <p role="status" className="mt-3 text-center text-sm">{notice && "Checkout isn't connected in this design preview."}</p>
      </aside>
    </div>
  );
}