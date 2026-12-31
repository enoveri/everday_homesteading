"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

/** A titled, horizontally scrolling row with arrow buttons. */
export function Shelf({
  title,
  href,
  gap = "gap-3",
  children,
}: {
  title: string;
  href?: string;
  gap?: string;
  children: React.ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const move = (direction: 1 | -1) =>
    track.current?.scrollBy({
      left: direction * track.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  return (
    <section>
      <div className="wrap mb-4 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        <div className="flex items-center gap-2">
          {href && (
            <Link href={href} className="px-2 py-2.5 font-semibold underline-offset-4 hover:underline">
              See all
            </Link>
          )}
          <button type="button" onClick={() => move(-1)} aria-label={`Scroll ${title} back`} className="hidden size-11 place-items-center rounded-full bg-white shadow-float hover:bg-soft md:grid">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={() => move(1)} aria-label={`Scroll ${title} forward`} className="hidden size-11 place-items-center rounded-full bg-white shadow-float hover:bg-soft md:grid">
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>
      <div ref={track} className={`rail ${gap} pb-2`}>
        {children}
      </div>
    </section>
  );
}