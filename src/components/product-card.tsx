import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { count, money, percentOff } from "@/lib/format";
import { defaultOption } from "@/lib/catalogue";
import type { Product } from "@/lib/types";
import { QuickAdd, SaveButton } from "./basket-controls";

export function ProductCard({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const { slug, name, unit, price, was, rating, ratings, images } = product;
  return (
    <article className={`group relative ${className}`}>
      <div className="relative aspect-square overflow-hidden rounded-[22px] bg-white ring-1 ring-line">
        <Image
          src={images[0]}
          alt=""
          fill
          sizes="(max-width: 640px) 46vw, 240px"
          className="object-contain p-2.5 transition-transform duration-500 group-hover:scale-[1.04]"
        />
        {was && (
          <span className="absolute left-3 top-3 rounded-full bg-sun px-2.5 py-1 text-[13px] font-bold text-offer">
            {percentOff(price, was)}% off
          </span>
        )}
      </div>
      <div className="px-1 pt-2.5">
        <h3 className="line-clamp-2 text-[15px] font-medium leading-snug">
          {/* The link covers the card; the buttons below sit above it. */}
          <Link href={`/products/${slug}`} className="after:absolute after:inset-0 after:rounded-[22px]">
            {name}
          </Link>
        </h3>
        <p className="mt-0.5 text-[13px] text-muted">{unit}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className={`font-bold ${was ? "text-offer" : ""}`}>{money(price)}</span>
          {was && (
            <s className="text-[13px] text-muted">
              <span className="sr-only">Was </span>
              {money(was)}
            </s>
          )}
        </p>
        {ratings > 0 && <p className="mt-1 flex items-center gap-1 text-[13px] text-muted">
          <Star className="size-3.5 fill-ink text-ink" aria-hidden="true" />
          <span className="font-semibold text-ink">{rating.toFixed(1)}</span> ({count(ratings)})
        </p>}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 aspect-square">
        <div className="pointer-events-auto absolute right-2.5 top-2.5 transition-opacity focus-within:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100">
          <SaveButton slug={slug} name={name} />
        </div>
        <div className="pointer-events-auto absolute bottom-2.5 right-2.5">
          {product.soldOut ? (
            <span className="rounded-full bg-ink px-3 py-1.5 text-[13px] font-bold text-white">Sold out</span>
          ) : (
            <QuickAdd slug={slug} name={name} option={defaultOption(product)} />
          )}
        </div>
      </div>
    </article>
  );
}