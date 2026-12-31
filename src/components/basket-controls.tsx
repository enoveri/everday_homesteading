"use client";

import { Heart, Minus, Plus } from "lucide-react";
import { addToBasket, setQty, toggleSaved, useShop } from "@/lib/shop-store";

export function Stepper({
  slug,
  option,
  qty,
  name,
  className = "",
}: {
  slug: string;
  option: string;
  qty: number;
  name: string;
  className?: string;
}) {
  return (
    <div
      className={`flex h-11 items-center justify-between rounded-full bg-brand text-white ${className}`}
    >
      <button
        type="button"
        className="grid size-11 place-items-center rounded-full hover:bg-brand-deep"
        aria-label={`Remove one ${name}`}
        onClick={() => setQty(slug, option, qty - 1)}
      >
        <Minus className="size-4" strokeWidth={2.6} />
      </button>
      <span className="min-w-6 text-center font-bold tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        className="grid size-11 place-items-center rounded-full hover:bg-brand-deep"
        aria-label={`Add one more ${name}`}
        onClick={() => setQty(slug, option, qty + 1)}
      >
        <Plus className="size-4" strokeWidth={2.6} />
      </button>
    </div>
  );
}

/** Round "+" on a product card that opens into a quantity stepper. */
export function QuickAdd({
  slug,
  name,
  option,
}: {
  slug: string;
  name: string;
  option: string;
}) {
  const { basket } = useShop();
  const line = basket.find((l) => l.slug === slug && l.option === option);

  if (line) {
    return (
      <Stepper
        slug={slug}
        option={option}
        qty={line.qty}
        name={name}
        className="w-32 shadow-float"
      />
    );
  }
  return (
    <button
      type="button"
      aria-label={`Add ${name} to basket`}
      onClick={() => addToBasket(slug, option)}
      className="grid size-11 place-items-center rounded-full bg-white text-ink shadow-float transition-colors hover:bg-brand hover:text-white"
    >
      <Plus className="size-5" strokeWidth={2.4} />
    </button>
  );
}

export function SaveButton({
  slug,
  name,
  label = false,
}: {
  slug: string;
  name: string;
  label?: boolean;
}) {
  const saved = useShop().saved.includes(slug);
  const icon = (
    <Heart
      className={`size-5 ${saved ? "fill-offer text-offer" : ""}`}
      strokeWidth={2.2}
    />
  );
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
      onClick={() => toggleSaved(slug)}
      className={
        label
          ? "flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white font-semibold shadow-float hover:bg-soft"
          : "grid size-11 place-items-center rounded-full bg-white/90 text-ink shadow-float hover:bg-white"
      }
    >
      {icon}
      {label && (saved ? "Saved" : "Save")}
    </button>
  );
}