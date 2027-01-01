"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { percent } from "@/lib/format";
import { useStudio } from "@/lib/studio/live";
import { setRange } from "@/lib/studio/store";
import { RANGES, type OrderStatus } from "@/lib/studio/types";

export const button = {
  primary:
    "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-brand px-4 font-semibold text-white hover:bg-brand-deep disabled:opacity-50",
  plain:
    "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-4 font-semibold ring-1 ring-line hover:bg-soft disabled:opacity-50",
  danger:
    "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-4 font-semibold text-offer ring-1 ring-offer/40 hover:bg-offer hover:text-white",
};
export const input =
  "h-11 w-full rounded-xl bg-white px-3 text-base ring-1 ring-[#b3a98f] placeholder:text-muted";
export const th = "px-2 py-3 first:pl-4 last:pr-4 md:px-4 md:first:pl-5 md:last:pr-5 text-left text-sm font-semibold text-muted";
export const td = "px-2 py-3 first:pl-4 last:pr-4 md:px-4 md:first:pl-5 md:last:pr-5 align-middle";

export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-extrabold tracking-[-0.035em] md:text-4xl">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}

export function RangePicker() {
  const { range } = useStudio();
  return (
    <div role="group" aria-label="Period" className="flex rounded-xl bg-white p-1 ring-1 ring-line">
      {RANGES.map((r) => (
        <button
          key={r}
          type="button"
          aria-pressed={range === r}
          onClick={() => setRange(r)}
          className="h-9 rounded-lg px-3 font-semibold aria-pressed:bg-brand aria-pressed:text-white"
        >
          {r} days
        </button>
      ))}
    </div>
  );
}

export function Panel({
  title,
  note,
  action,
  children,
  className = "",
  flush = false,
}: {
  title: string;
  note?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Lets a table run to the panel's edges. */
  flush?: boolean;
}) {
  return (
    <section className={`relative min-w-0 overflow-hidden rounded-2xl bg-white ring-1 ring-line ${className}`}>
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          {note && <p className="text-sm text-muted">{note}</p>}
        </div>
        {action}
      </div>
      <div className={flush ? "" : "px-5 pb-5"}>{children}</div>
    </section>
  );
}

export function Delta({ value, goodWhenUp = true, days }: { value: number | null; goodWhenUp?: boolean; days: number }) {
  if (value === null) return <p className="mt-1 text-sm text-muted">No earlier figure to compare</p>;
  const up = value >= 0;
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-1 text-sm text-muted">
      <span className={`inline-flex items-center gap-0.5 font-bold ${up === goodWhenUp ? "text-brand" : "text-offer"}`}>
        <Icon className="size-3.5" aria-hidden="true" />
        <span className="sr-only">{up ? "Up" : "Down"}</span>
        {percent(Math.abs(value))}
      </span>
      on the {days} days before
    </p>
  );
}

export function Tile({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl bg-white p-4 ring-1 ring-line md:p-5">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-1 text-xl font-extrabold sm:text-2xl tracking-tight md:text-[28px]">{value}</p>
      {children}
    </div>
  );
}

const TONES: Record<string, string> = {
  New: "bg-sun text-ink",
  Packing: "bg-[#dfe9fb] text-[#1d4585]",
  "Out for delivery": "bg-[#e9e3f8] text-[#46358c]",
  Delivered: "bg-[#dcefe2] text-brand-deep",
  Cancelled: "bg-[#ecebe6] text-[#4d4b42]",
  Refunded: "bg-[#f9dfe6] text-offer",
  Paid: "bg-[#dcefe2] text-brand-deep",
  "Check payment": "bg-sun text-ink",
  "Not paid": "bg-[#f9dfe6] text-offer",
  "Cash due": "bg-[#ecebe6] text-[#4d4b42]",
  "In stock": "bg-[#dcefe2] text-brand-deep",
  Low: "bg-sun text-ink",
  Out: "bg-offer text-white",
  Hidden: "bg-[#ecebe6] text-[#4d4b42]",
  Active: "bg-[#dcefe2] text-brand-deep",
  Invited: "bg-sun text-ink",
  Suspended: "bg-[#f9dfe6] text-offer",
};

export function Pill({ children }: { children: OrderStatus | string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-bold ${TONES[children] ?? "bg-soft"}`}>
      {children}
    </span>
  );
}

export function Tabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar flex gap-1 overflow-x-auto p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className="flex h-10 flex-none items-center gap-1.5 rounded-xl px-3.5 font-semibold hover:bg-soft aria-pressed:bg-ink aria-pressed:text-white"
        >
          {o.label}
          {o.count !== undefined && <span className="text-sm opacity-75 tabular-nums">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

/** Side sheet built on the native dialog, so focus and Escape are handled by the browser. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="ml-auto mr-0 h-dvh max-h-none w-full max-w-xl bg-white p-0 text-ink backdrop:bg-black/45 md:rounded-l-3xl"
    >
      <div className="flex min-h-full flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white px-6 py-4">
          <h2 id={id} className="text-xl font-extrabold tracking-tight">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="grid size-11 flex-none place-items-center rounded-full hover:bg-soft">
            <X className="size-5" />
          </button>
        </header>
        <div className="flex flex-1 flex-col p-6">{children}</div>
      </div>
    </dialog>
  );
}

export const PAGE = 20;

export function Pager({ page, total, onPage }: { page: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  if (total <= PAGE) return null;
  return (
    <div className="flex items-center justify-between border-t border-line px-5 py-3">
      <p className="text-sm text-muted">
        {page * PAGE + 1} to {Math.min(total, (page + 1) * PAGE)} of {total}
      </p>
      <div className="flex gap-2">
        <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => onPage(page - 1)} className={`${button.plain} !px-3`}>
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" aria-label="Next page" disabled={page >= pages - 1} onClick={() => onPage(page + 1)} className={`${button.plain} !px-3`}>
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}

export function Nothing({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-12 text-center text-muted">{children}</p>;
}
