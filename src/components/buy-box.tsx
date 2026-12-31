"use client";

import { Share } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { isColour } from "@/lib/colours";
import { addToBasket, useShop } from "@/lib/shop-store";
import type { Product } from "@/lib/types";
import { SaveButton, Stepper } from "./basket-controls";
import { Swatch } from "./swatch";

export function BuyBox({ product }: { product: Product }) {
  const [picked, setPicked] = useState(() => (product.options ?? []).map((o) => o.values[0]));
  const [shared, setShared] = useState("");
  const option = picked.join(" / ");
  const line = useShop().basket.find((l) => l.slug === product.slug && l.option === option);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: location.href });
      } else {
        await navigator.clipboard.writeText(location.href);
        setShared("Link copied");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setShared("Couldn't share");
    }
  }

  return (
    <div className="mt-6">
      {product.options?.map((o, i) => isColour(o) && o.values.length === 1 ? (
        <p key={o.name} className="mb-5 flex items-center gap-2"><span className="font-bold">{o.name}</span> <Swatch name={o.values[0]} /> {o.values[0]}</p>
      ) : (
        <fieldset key={o.name} className="mb-5">
          <legend className="mb-2"><span className="font-bold">{o.name}</span> {picked[i]}</legend>
          <div className="flex flex-wrap gap-2">
            {o.values.map((value) => (
              <label key={value} className="cursor-pointer">
                <input type="radio" name={`${product.slug}-${o.name}`} value={value} checked={picked[i] === value} onChange={() => setPicked(picked.map((v, j) => (j === i ? value : v)))} className="peer sr-only" />
                <span className="flex h-11 min-w-12 items-center justify-center gap-2 rounded-full bg-white px-4 font-semibold shadow-float ring-ink peer-checked:ring-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">{isColour(o) && <Swatch name={value} className="size-5" />}{value}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {product.soldOut ? (
        <p className="grid h-14 place-items-center rounded-full bg-soft text-lg font-bold">Sold out for now</p>
      ) : line ? (
        <div className="flex gap-3">
          <Stepper slug={product.slug} option={option} qty={line.qty} name={product.name} className="h-14 flex-1 px-1.5 text-lg" />
          <Link href="/basket" className="grid h-14 flex-1 place-items-center rounded-full bg-ink font-bold text-white hover:bg-black">Go to basket</Link>
        </div>
      ) : (
        <button type="button" onClick={() => addToBasket(product.slug, option)} className="h-14 w-full rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-deep">Add to basket</button>
      )}
      <div className="mt-3 flex gap-3">
        <SaveButton slug={product.slug} name={product.name} label />
        <button type="button" onClick={share} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white font-semibold shadow-float hover:bg-soft">
          <Share className="size-5" aria-hidden="true" />
          <span aria-live="polite">{shared || "Share"}</span>
        </button>
      </div>
    </div>
  );
}