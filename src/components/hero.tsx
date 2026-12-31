"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Edit } from "@/lib/types";
import { Cutouts } from "./cutouts";

export function Hero({ slides }: { slides: Edit[] }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setActive((a) => (a + 1) % slides.length), 6500);
    return () => clearTimeout(timer);
  }, [playing, active, slides.length]);

  return (
    <section aria-label="Featured" className="wrap">
      <div className="relative h-[560px] md:h-[min(70vh,540px)] md:min-h-[400px] overflow-hidden rounded-[32px] text-white">
        {slides.map((slide, i) => (
          <div key={slide.title} inert={i !== active} style={{ backgroundColor: slide.color }} className={`absolute inset-0 transition-opacity duration-700 ${i === active ? "opacity-100" : "opacity-0"}`}>
            <div className="absolute inset-x-0 top-0 h-[42%] md:inset-y-0 md:left-1/3 md:h-auto">
              <Cutouts images={slide.images} layout="wide" eager={i === 0} />
            </div>
            <div className="absolute inset-x-0 bottom-0 p-6 pb-20 md:p-10 md:pb-24">
              <h2 className="max-w-[11ch] text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold leading-[0.98] tracking-[-0.045em]">{slide.title}</h2>
              <p className="mt-3 max-w-xs text-lg font-medium">{slide.text}</p>
              <Link href={slide.href} className="mt-5 inline-flex h-12 items-center rounded-full bg-white px-6 font-bold text-ink hover:bg-soft">{slide.cta}</Link>
            </div>
          </div>
        ))}
        <div className="absolute bottom-5 left-4 flex items-center md:left-8">
          {slides.map((slide, i) => (
            <button key={slide.title} type="button" aria-label={`Show ${slide.title}`} aria-current={i === active} onClick={() => setActive(i)} className="grid h-11 min-w-8 place-items-center px-1.5">
              <span className={`h-2 rounded-full transition-all ${i === active ? "w-7 bg-white" : "w-2 bg-white/60"}`} />
            </button>
          ))}
          <button type="button" aria-label={playing ? "Pause slides" : "Play slides"} onClick={() => setPlaying(!playing)} className="grid size-11 place-items-center">
            {playing ? <Pause className="size-4 fill-white" /> : <Play className="size-4 fill-white" />}
          </button>
        </div>
      </div>
    </section>
  );
}