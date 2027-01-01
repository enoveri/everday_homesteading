"use client";

import { Download, Search } from "lucide-react";
import { useState } from "react";
import { downloadCsv } from "@/lib/csv";
import { count, money, percent } from "@/lib/format";
import { longDate, shortDate } from "@/lib/studio/dates";
import { isSale } from "@/lib/studio/metrics";
import { useStudio } from "@/lib/studio/live";
import type { Customer, Order, Staff } from "@/lib/studio/types";
import { Team } from "./team";
import { Nothing, PAGE, PageHead, Pager, Pill, Sheet, Tabs, Tile, button, input, td, th } from "./ui";

/** staff is null for people who can't manage the team. */
export function Users({ staff, shared }: { staff: Staff[] | null; shared: boolean }) {
  const [tab, setTab] = useState<"customers" | "team">(shared && staff ? "team" : "customers");
  const { customers } = useStudio();
  return (
    <>
      <PageHead title="Users">
        {staff && <div className="rounded-2xl bg-white ring-1 ring-line">
          <Tabs label="User type" value={tab} onChange={setTab} options={[{ value: "customers", label: "Customers", count: customers.length }, { value: "team", label: "Team", count: staff.length }]} />
        </div>}
      </PageHead>
      {staff && tab === "team" ? <Team staff={staff} shared={shared} /> : <Customers />}
    </>
  );
}

type Row = Customer & { orders: Order[]; spent: number; last: string };
const SORTS = { spent: "Highest spend", orders: "Most orders", last: "Latest order", joined: "Newest" } as const;

function Customers() {
  const { customers, orders } = useStudio();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<keyof typeof SORTS>("spent");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  const theirs = new Map<string, Order[]>();
  for (const o of orders) {
    const list = theirs.get(o.customerId);
    if (list) list.push(o);
    else theirs.set(o.customerId, [o]);
  }
  const rows: Row[] = customers.map((c) => {
    const list = theirs.get(c.id) ?? [];
    return { ...c, orders: list, last: list[0]?.date ?? "", spent: list.filter(isSale).reduce((t, o) => t + o.total, 0) };
  });
  const q = query.trim().toLowerCase();
  const shown = rows
    .filter((r) => !q || `${r.name} ${r.email} ${r.area}`.toLowerCase().includes(q))
    .sort((a, b) => sort === "spent" ? b.spent - a.spent : sort === "orders" ? b.orders.length - a.orders.length : b[sort].localeCompare(a[sort]));
  const start = Math.min(page, Math.max(0, Math.ceil(shown.length / PAGE) - 1));
  const repeat = rows.filter((r) => r.orders.length > 1).length;
  const bought = rows.filter((r) => r.orders.length).length;
  const open = rows.find((r) => r.id === openId);

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Tile label="Customers" value={count(rows.length)} />
        <Tile label="Ordered more than once" value={percent(repeat / Math.max(1, bought))} />
        <Tile label="Average spend each" value={money(Math.round(rows.reduce((t, r) => t + r.spent, 0) / Math.max(1, bought)))} />
      </div>
      <section className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        <div className="flex flex-col gap-2 border-b border-line p-3 sm:flex-row">
          <label className="relative flex-1"><span className="sr-only">Search customers</span>
            <Search className="absolute left-3 top-3.5 size-4 text-muted" aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} placeholder="Name, email or area" className={`${input} pl-9`} />
          </label>
          <label className="sm:w-48"><span className="sr-only">Sort customers</span>
            <select value={sort} onChange={(e) => { setSort(e.target.value as keyof typeof SORTS); setPage(0); }} className={input}>{Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
          <button type="button" className={button.plain} onClick={() => downloadCsv("customers.csv", ["Name", "Email", "Area", "Joined", "Orders", "Spent UGX"], shown.map((r) => [r.name, r.email, r.area, r.joined, r.orders.length, r.spent]))}>
            <Download className="size-4" aria-hidden="true" /> Export
          </button>
        </div>
        {shown.length ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line"><tr><th className={th}>Customer</th><th className={`${th} hidden md:table-cell`}>Area</th><th className={`${th} hidden text-right sm:table-cell`}>Orders</th><th className={`${th} hidden lg:table-cell`}>Last order</th><th className={`${th} text-right`}>Spent</th></tr></thead>
              <tbody className="divide-y divide-line">
                {shown.slice(start * PAGE, (start + 1) * PAGE).map((r) => (
                  <tr key={r.id} className="hover:bg-soft/60">
                    <td className={td}><button type="button" onClick={() => setOpenId(r.id)} className="py-1 text-left font-semibold underline-offset-4 hover:underline">{r.name}</button><p className="break-all text-sm text-muted">{r.email}</p></td>
                    <td className={`${td} hidden md:table-cell`}>{r.area}</td>
                    <td className={`${td} hidden text-right tabular-nums sm:table-cell`}>{r.orders.length}</td>
                    <td className={`${td} hidden lg:table-cell`}>{r.last ? shortDate(r.last) : "None yet"}</td>
                    <td className={`${td} whitespace-nowrap text-right font-semibold tabular-nums`}>{money(r.spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Nothing>No customers match that search.</Nothing>}
        <Pager page={start} total={shown.length} onPage={setPage} />
      </section>
      {open && (
        <Sheet title={open.name} onClose={() => setOpenId(null)}>
          <p className="break-words">{open.email}</p>
          <p className="text-muted">{open.area}, customer since {longDate(open.joined)}</p>
          <div className="mt-5 grid grid-cols-2 gap-3"><Tile label="Spent" value={money(open.spent)} /><Tile label="Orders" value={count(open.orders.length)} /></div>
          <h3 className="mb-2 mt-7 text-lg font-bold">Orders</h3>
          <ul className="divide-y divide-line border-y border-line">
            {open.orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-3"><span><b>{o.id}</b><span className="block text-sm text-muted">{longDate(o.date)}</span></span><Pill>{o.status}</Pill><span className="whitespace-nowrap font-semibold tabular-nums">{money(o.total)}</span></li>
            ))}
          </ul>
        </Sheet>
      )}
    </>
  );
}
