"use client";

import { Check, Download, Search, UserPlus } from "lucide-react";
import { useState } from "react";
import { downloadCsv } from "@/lib/csv";
import { count, money, percent } from "@/lib/format";
import { longDate, shortDate } from "@/lib/studio/dates";
import { isSale } from "@/lib/studio/metrics";
import { useStudio } from "@/lib/studio/live";
import { saveStaff } from "@/lib/studio/store";
import { ROLES, type Customer, type Order, type Role, type Staff } from "@/lib/studio/types";
import { Field, Nothing, PAGE, PageHead, Pager, Panel, Pill, Sheet, Tabs, Tile, button, input, td, th } from "./ui";

export function Users() {
  const [tab, setTab] = useState<"customers" | "team">("customers");
  const { customers, staff } = useStudio();
  return (
    <>
      <PageHead title="Users">
        <div className="rounded-2xl bg-white ring-1 ring-line">
          <Tabs label="User type" value={tab} onChange={setTab} options={[{ value: "customers", label: "Customers", count: customers.length }, { value: "team", label: "Team", count: staff.length }]} />
        </div>
      </PageHead>
      {tab === "customers" ? <Customers /> : <Team />}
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

const ACCESS: { area: string; roles: Role[] }[] = [
  { area: "See the overview and analytics", roles: ["Owner", "Manager", "Accountant"] },
  { area: "Update orders", roles: ["Owner", "Manager", "Support"] },
  { area: "Refund orders", roles: ["Owner", "Manager"] },
  { area: "Edit products and stock", roles: ["Owner", "Manager", "Stock keeper"] },
  { area: "See finances and add expenses", roles: ["Owner", "Accountant"] },
  { area: "See customers", roles: ["Owner", "Manager", "Support"] },
  { area: "Manage the team", roles: ["Owner"] },
];

function Team() {
  const { staff } = useStudio();
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const owners = staff.filter((s) => s.role === "Owner" && s.status === "Active").length;
  // The shop must always keep one owner who can sign in.
  const lastOwner = (s: Staff) => s.role === "Owner" && s.status === "Active" && owners === 1;
  const update = (id: string, change: Partial<Staff>) => saveStaff(staff.map((s) => (s.id === id ? { ...s, ...change } : s)));

  return (
    <>
      <Panel title="Team" note="People who can open the studio" flush action={<button type="button" className={button.primary} onClick={() => { setError(""); setInviting(true); }}><UserPlus className="size-4" aria-hidden="true" /> Add person</button>}>
        <ul className="divide-y divide-line border-t border-line">
          {staff.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-brand font-bold text-white">{s.name.slice(0, 1).toUpperCase()}</span>
              <span className="min-w-0 flex-1 basis-40"><span className="block font-semibold">{s.name}</span><span className="block break-all text-sm text-muted">{s.email}</span></span>
              <Pill>{s.status}</Pill>
              <label><span className="sr-only">Role for {s.name}</span>
                <select value={s.role} disabled={lastOwner(s)} onChange={(e) => update(s.id, { role: e.target.value as Role })} className={`${input} !w-40 disabled:bg-soft`}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
              </label>
              {lastOwner(s) ? <span className="w-52 text-sm text-muted">The only owner can&apos;t be changed</span> : removing === s.id ? (
                <span className="flex w-52 gap-2">
                  <button type="button" className={button.danger} onClick={() => { saveStaff(staff.filter((x) => x.id !== s.id)); setRemoving(null); }}>Remove</button>
                  <button type="button" className={button.plain} onClick={() => setRemoving(null)}>Keep</button>
                </span>
              ) : (
                <span className="flex w-52 gap-2">
                  <button type="button" className={button.plain} onClick={() => update(s.id, { status: s.status === "Suspended" ? "Active" : "Suspended" })}>{s.status === "Suspended" ? "Restore" : "Suspend"}</button>
                  <button type="button" className={button.plain} aria-label={`Remove ${s.name}`} onClick={() => setRemoving(s.id)}>Remove</button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="What each role can do" note="Planned access. It takes effect once sign-in is connected." className="mt-3" flush>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px]">
            <thead className="border-y border-line"><tr><th className={th}>Access</th>{ROLES.map((r) => <th key={r} className={`${th} !text-center`}>{r}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {ACCESS.map((a) => (
                <tr key={a.area}><th scope="row" className={`${td} text-left font-medium`}>{a.area}</th>
                  {ROLES.map((r) => <td key={r} className={`${td} text-center`}>{a.roles.includes(r) ? <><Check className="mx-auto size-5 text-brand" strokeWidth={3} aria-hidden="true" /><span className="sr-only">Yes</span></> : <span className="text-muted">No</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {inviting && (
        <Sheet title="Add person" onClose={() => setInviting(false)}>
          <form
            className="flex flex-1 flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const email = String(form.get("email")).trim().toLowerCase();
              if (staff.some((s) => s.email.toLowerCase() === email)) return setError("Someone on the team already uses that email.");
              saveStaff([...staff, { id: `S-${crypto.randomUUID()}`, name: String(form.get("name")).trim(), email, role: form.get("role") as Role, status: "Invited" }]);
              setInviting(false);
            }}
          >
            <Field label="Name"><input name="name" required pattern=".*\S.*" title="Enter a name" maxLength={80} className={input} /></Field>
            <Field label="Email"><input name="email" type="email" required className={input} /></Field>
            <Field label="Role"><select name="role" defaultValue="Support" className={input}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
            <p className="text-muted">No email is sent in this preview.</p>
            <p role="alert" className="font-semibold text-offer">{error}</p>
            <button type="submit" className={`${button.primary} mt-auto`}>Add person</button>
          </form>
        </Sheet>
      )}
    </>
  );
}
