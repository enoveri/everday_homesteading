"use client";

import Image from "next/image";
import { useState } from "react";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  return (
    <div className="flex flex-col-reverse gap-3 md:sticky md:top-24 md:flex-row">
      {images.length > 1 && (
        <div className="flex gap-2 md:flex-col">
          {images.map((src, i) => (
            <button key={src} type="button" aria-label={`Show view ${i + 1} of ${name}`} aria-pressed={i === active} onClick={() => setActive(i)} className="relative size-16 overflow-hidden rounded-2xl bg-white ring-1 ring-line aria-pressed:ring-2 aria-pressed:ring-ink">
              <Image src={src} alt="" fill sizes="64px" className="object-contain p-1.5" />
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-square max-h-[calc(100dvh-130px)] min-w-0 flex-1 overflow-hidden rounded-[32px] bg-white ring-1 ring-line">
        <Image key={images[active]} src={images[active]} alt={name} fill loading="eager" fetchPriority="high" sizes="(max-width: 768px) 100vw, 620px" className="object-contain p-[8%]" />
      </div>
    </div>
  );
}