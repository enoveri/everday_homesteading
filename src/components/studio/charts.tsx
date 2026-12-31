"use client";

import { useEffect, useRef, useState } from "react";
import { money, percent, short } from "@/lib/format";
import { shortDate } from "@/lib/studio/dates";

/** Checked for colour-blind separation on white; gold always ships with a legend and table. */
const GREEN = "#2f7d4a";
const GOLD = "#d99a00";
const REST = "#a39c8a";
const GRID = "#ebe0cc";

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** A round axis maximum and its three gridlines. */
function scale(max: number) {
  const raw = Math.max(1, max) / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  return { top: step * 3, ticks: [0, step, step * 2, step * 3] };
}

function Key({ color, label, line = false }: { color: string; label: string; line?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span className={line ? "h-0.5 w-4" : "size-3 rounded-[3px]"} style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

function TableView({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="inline-block cursor-pointer py-1 font-semibold underline-offset-4 hover:underline">View as table</summary>
      <div className="mt-2 max-h-64 overflow-auto">
        <table className="w-full tabular-nums">
          <thead>
            <tr>{head.map((h, i) => <th key={h} className={`py-1 pr-4 font-semibold ${i ? "text-right" : "text-left"}`}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-t border-line">
                {row.map((c, i) => <td key={i} className={`py-1 pr-4 ${i ? "text-right" : ""}`}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Tip({ x, width, children }: { x: number; width: number; children: React.ReactNode }) {
  const right = x > width / 2;
  return (
    <div
      className="pointer-events-none absolute top-1 z-10 whitespace-nowrap rounded-xl bg-white px-3 py-2 text-sm shadow-float ring-1 ring-line"
      style={right ? { right: width - x + 12 } : { left: x + 12 }}
    >
      {children}
    </div>
  );
}

const H = 240;
const PAD = { top: 12, right: 14, bottom: 26, left: 46 };

export type Point = { date: string; value: number };

/** Daily values for this period, with the previous period behind it. */
export function TrendChart({ now, before, label }: { now: Point[]; before: Point[]; label: string }) {
  const [ref, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const last = now.length - 1;
  const { top, ticks } = scale(Math.max(...now.map((p) => p.value), ...before.map((p) => p.value)));
  const x = (i: number) => PAD.left + (i / Math.max(1, last)) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v / top) * (H - PAD.top - PAD.bottom);
  const path = (points: Point[]) =>
    points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const marks = [...new Set((width < 480 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map((f) => Math.round(f * last)))];
  const active = at === null ? null : Math.min(at, last);

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-5 gap-y-1">
        <Key line color={GREEN} label="This period" />
        <Key line color={REST} label="Period before" />
      </div>
      <div
        ref={ref}
        className="relative touch-pan-y rounded-lg"
        tabIndex={0}
        role="img"
        aria-label={`${label} by day. Use the left and right arrow keys to read each day, or open the table below.`}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const ratio = (e.clientX - box.left - PAD.left) / (width - PAD.left - PAD.right);
          setAt(Math.round(Math.max(0, Math.min(1, ratio)) * last));
        }}
        onPointerLeave={() => setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setAt(Math.min(last, (at ?? -1) + 1));
          if (e.key === "ArrowLeft") setAt(Math.max(0, (at ?? last + 1) - 1));
        }}
      >
        <svg width={width} height={H} className="block max-w-full" aria-hidden="true">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="13" fill="#625f50" className="tabular-nums">{short(t)}</text>
            </g>
          ))}
          {marks.map((i) => (
            <text key={i} x={x(i)} y={H - 6} fontSize="13" fill="#625f50" textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"}>{shortDate(now[i].date)}</text>
          ))}
          <path d={path(before)} fill="none" stroke={REST} strokeWidth="2" strokeLinejoin="round" />
          <path d={`${path(now)}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={GREEN} opacity="0.1" />
          <path d={path(now)} fill="none" stroke={GREEN} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={y(0)} stroke="#1c2118" />}
          <circle cx={x(active ?? last)} cy={y(now[active ?? last].value)} r="5" fill={GREEN} stroke="#fff" strokeWidth="2" />
        </svg>
        {active !== null && (
          <Tip x={x(active)} width={width}>
            <p className="text-muted">{shortDate(now[active].date)}</p>
            <p className="font-bold">{money(now[active].value)}</p>
            {before[active] && <p className="text-muted">{money(before[active].value)} on {shortDate(before[active].date)}</p>}
          </Tip>
        )}
        <span className="sr-only" aria-live="polite">
          {active !== null && `${shortDate(now[active].date)}: ${money(now[active].value)}`}
        </span>
      </div>
      <TableView head={["Day", "This period", "Period before"]} rows={now.map((p, i) => [shortDate(p.date), money(p.value), before[i] ? money(before[i].value) : ""])} />
    </div>
  );
}

export type Pair = { label: string; a: number; b: number };

/** Two columns per time bucket, such as sales against total costs. */
export function PairColumns({ data, names }: { data: Pair[]; names: [string, string] }) {
  const [ref, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const { top, ticks } = scale(Math.max(...data.flatMap((d) => [d.a, d.b])));
  const band = (width - PAD.left - PAD.right) / data.length;
  const bar = Math.min(24, (band - 12) / 2);
  const y = (v: number) => PAD.top + (1 - v / top) * (H - PAD.top - PAD.bottom);
  const column = (x: number, v: number) => {
    const r = Math.min(4, y(0) - y(v), bar / 2);
    return `M${x} ${y(0)}V${y(v) + r}Q${x} ${y(v)} ${x + r} ${y(v)}H${x + bar - r}Q${x + bar} ${y(v)} ${x + bar} ${y(v) + r}V${y(0)}Z`;
  };
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-5 gap-y-1">
        <Key color={GREEN} label={names[0]} />
        <Key color={GOLD} label={names[1]} />
      </div>
      <div ref={ref} className="relative" onPointerLeave={() => setAt(null)}>
        <svg width={width} height={H} className="block max-w-full" role="group" aria-label={`${names[0]} and ${names[1].toLowerCase()} over time`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="13" fill="#625f50">{short(t)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const mid = PAD.left + band * (i + 0.5);
            return (
              <g key={d.label} tabIndex={0} role="img" aria-label={`${d.label}: ${names[0]} ${money(d.a)}, ${names[1]} ${money(d.b)}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} opacity={at === null || at === i ? 1 : 0.55}>
                <rect x={mid - band / 2} y={0} width={band} height={H} fill="transparent" />
                <path d={column(mid - bar - 1, d.a)} fill={GREEN} />
                <path d={column(mid + 1, d.b)} fill={GOLD} />
                {(band >= 52 || i % 2 === 0) && <text x={mid} y={H - 6} fontSize="13" fill="#625f50" textAnchor="middle">{d.label}</text>}
              </g>
            );
          })}
        </svg>
        {at !== null && data[at] && (
          <Tip x={PAD.left + band * (at + 0.5)} width={width}>
            <p className="text-muted">From {data[at].label}</p>
            <p><b>{money(data[at].a)}</b> {names[0].toLowerCase()}</p>
            <p><b>{money(data[at].b)}</b> {names[1].toLowerCase()}</p>
          </Tip>
        )}
      </div>
      <TableView head={["From", ...names]} rows={data.map((d) => [d.label, money(d.a), money(d.b)])} />
    </div>
  );
}

/** Ranked bars with the name, value and share in plain text. */
export function BarList({ rows, format = money }: { rows: { key: string; value: number }[]; format?: (n: number) => string }) {
  const total = rows.reduce((t, r) => t + r.value, 0);
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!total) return <p className="py-8 text-center text-muted">Nothing in this period.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="mb-1 flex justify-between gap-3">
            <span className="min-w-0 truncate font-medium">{r.key}</span>
            <span className="whitespace-nowrap tabular-nums">
              <b>{format(r.value)}</b> <span className="text-sm text-muted">{percent(r.value / total)}</span>
            </span>
          </div>
          <div className="h-2.5 rounded-r bg-soft">
            <div className="h-full rounded-r" style={{ width: `${(r.value / max) * 100}%`, backgroundColor: GREEN }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Spark({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const points = values.map((v, i) => `${((i / Math.max(1, values.length - 1)) * 116 + 2).toFixed(1)},${(26 - (v / max) * 22).toFixed(1)}`);
  return (
    <svg viewBox="0 0 120 30" className="mt-3 h-8 w-full" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points.join(" ")} fill="none" stroke={GREEN} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOTS = ["12am", "3am", "6am", "9am", "12pm", "3pm", "6pm", "9pm"];

/** Orders by weekday and three-hour slot, light to dark green. */
export function BusyGrid({ cells }: { cells: number[][] }) {
  const max = Math.max(1, ...cells.flat());
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[440px] table-fixed border-separate border-spacing-0.5 text-center text-sm tabular-nums">
        <thead>
          <tr>
            <td className="w-11" />
            {SLOTS.map((s) => <th key={s} scope="col" className="pb-1 font-medium text-muted">{s}</th>)}
          </tr>
        </thead>
        <tbody>
          {cells.map((row, d) => (
            <tr key={DAYS[d]}>
              <th scope="row" className="text-left font-medium text-muted">{DAYS[d]}</th>
              {row.map((n, h) => {
                const share = n / max;
                return (
                  <td key={h} className="h-9 rounded" style={{ backgroundColor: `color-mix(in oklab, #1f5a35 ${Math.round(share * 100)}%, #edf4ec)`, color: share > 0.65 ? "#fff" : "#1c2118" }}>{n}</td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
