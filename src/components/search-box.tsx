"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import { useEffect, useState } from "react";

const HINTS = ["What are you shopping for?", "Try frying pan", "Try headphones", "Try sneakers"];

export function SearchBox() {
  const [hint, setHint] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setHint((h) => (h + 1) % HINTS.length), 3500);
    return () => clearInterval(timer);
  }, []);

  return (
    <Form action="/search" role="search" className="flex h-13 items-center rounded-full bg-white pl-5 pr-1.5 shadow-float ring-1 ring-line focus-within:ring-2 focus-within:ring-brand">
      <input
        type="search"
        name="q"
        required
        aria-label="Search products"
        placeholder={HINTS[hint]}
        autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent text-base placeholder:text-muted focus-visible:outline-none"
      />
      <button type="submit" aria-label="Search" className="grid size-10 place-items-center rounded-full bg-soft hover:bg-line">
        <Search className="size-5" />
      </button>
    </Form>
  );
}