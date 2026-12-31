"use client";

import { useRef, useState } from "react";

/** Oversized department names; picking one swaps the products underneath. */
export function DepartmentPicker({
  items,
}: {
  items: { slug: string; name: string; panel: React.ReactNode }[];
}) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const pick = (index: number, focus = false) => {
    const next = (index + items.length) % items.length;
    setActive(next);
    const tab = tabs.current[next];
    const track = tab?.parentElement;
    if (!tab || !track) return;
    track.scrollTo({
      left: tab.offsetLeft - (track.clientWidth - tab.clientWidth) / 2,
      behavior: "smooth",
    });
    if (focus) tab.focus({ preventScroll: true });
  };

  return (
    <section aria-label="Shop by department">
      <div role="tablist" aria-label="Departments" className="rail relative gap-10 py-4 md:gap-16">
        {items.map((item, i) => (
          <button
            key={item.slug}
            ref={(el) => { tabs.current[i] = el; }}
            type="button"
            role="tab"
            id={`tab-${item.slug}`}
            aria-selected={i === active}
            aria-controls="department-panel"
            tabIndex={i === active ? 0 : -1}
            onClick={() => pick(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") pick(i + 1, true);
              if (e.key === "ArrowLeft") pick(i - 1, true);
            }}
            className={`whitespace-nowrap text-[clamp(3rem,8vw,6.5rem)] font-extrabold leading-[1.1] tracking-[-0.055em] transition-colors ${i === active ? "text-ink" : "text-[#8b9086] hover:text-muted"}`}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="department-panel" aria-labelledby={`tab-${items[active].slug}`} className="mt-4">
        {items[active].panel}
      </div>
    </section>
  );
}