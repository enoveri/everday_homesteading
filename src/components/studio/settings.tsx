"use client";

import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MAX_AREAS, PLACES, type ShopSettings } from "@/lib/settings";
import { saveSettings } from "@/lib/studio/settings-actions";
import { Field, PageHead, Panel, button, input } from "./ui";

/** Fees stay text while typing, so an empty box isn't mistaken for free delivery. */
type Row = { key: number; name: string; fee: string };
type Form = Omit<ShopSettings, "areas"> & { rows: Row[] };

const toForm = ({ areas, ...rest }: ShopSettings): Form => ({ ...rest, rows: areas.map((a, key) => ({ key, name: a.name, fee: String(a.fee) })) });

export function Settings({ version: first, saved }: { version: number; saved: ShopSettings }) {
  const [form, setForm] = useState(() => toForm(saved));
  const [version, setVersion] = useState(first);
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ error: false, text: "" });
  const nextKey = useRef(saved.areas.length);

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  function change(part: Partial<Form>) {
    setForm((f) => ({ ...f, ...part }));
    setChanged(true);
    setMessage({ error: false, text: "" });
  }
  const setRow = (key: number, part: Partial<Row>) => change({ rows: form.rows.map((r) => (r.key === key ? { ...r, ...part } : r)) });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const { rows, ...rest } = form;
    const areas = rows.map((r) => ({ name: r.name, fee: r.fee.trim() === "" ? -1 : Number(r.fee) }));
    const result = await saveSettings(version, { ...rest, areas }).catch(() => ({ error: "That didn't save. Check your connection and try again." }));
    setBusy(false);
    if (result.error !== undefined) return setMessage({ error: true, text: result.error });
    nextKey.current = result.settings.areas.length;
    setForm(toForm(result.settings));
    setVersion(result.version);
    setChanged(false);
    setMessage({ error: false, text: "Saved. The shop will show the new details." });
  }

  const pay = (key: "mtn" | "airtel", label: string) => (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-2 font-bold">{label}</legend>
      <Field label="Number or merchant code"><input value={form[key].number} maxLength={30} inputMode="tel" autoComplete="off" onChange={(e) => change({ [key]: { ...form[key], number: e.target.value } })} className={input} /></Field>
      <Field label="Registered name"><input value={form[key].name} maxLength={60} autoComplete="off" onChange={(e) => change({ [key]: { ...form[key], name: e.target.value } })} className={input} /></Field>
    </fieldset>
  );

  return (
    <form onSubmit={submit} className="max-w-4xl">
      <PageHead title="Settings" />

      <div className="space-y-3">
        <Panel title="Mobile money" note="Customers send payments here. Leave one empty and its order page says you'll call with the number.">
          <div className="space-y-6">
            {pay("mtn", "MTN MoMo")}
            {pay("airtel", "Airtel Money")}
          </div>
        </Panel>
        <Panel title="Contact details" note="Shown at the bottom of the shop and on order pages. Empty ones are hidden.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone"><input type="tel" value={form.phone} maxLength={30} autoComplete="off" onChange={(e) => change({ phone: e.target.value })} className={input} /></Field>
            <Field label="Contact email" hint="General questions"><input type="email" value={form.contactEmail} maxLength={120} autoComplete="off" onChange={(e) => change({ contactEmail: e.target.value })} className={input} /></Field>
            <Field label="Support email" hint="Help with an order"><input type="email" value={form.supportEmail} maxLength={120} autoComplete="off" onChange={(e) => change({ supportEmail: e.target.value })} className={input} /></Field>
          </div>
        </Panel>
        <Panel title="Delivery fees" note="Shoppers choose from these locations. Anywhere else, you agree the fee by phone. Use 0 for free delivery.">
          <datalist id="places">{PLACES.map((p) => <option key={p} value={p} />)}</datalist>
          {form.rows.length > 0 && (
            <ul className="mb-4 space-y-2">
              {form.rows.map((row) => (
                <li key={row.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,8rem)_2.75rem] items-center gap-2">
                  <input aria-label="Location" list="places" value={row.name} maxLength={60} autoComplete="off" placeholder="Location" autoFocus={changed && !row.name} onChange={(e) => setRow(row.key, { name: e.target.value })} className={input} />
                  <input aria-label={`Fee in UGX for ${row.name || "this location"}`} type="number" min={0} step={1} inputMode="numeric" value={row.fee} placeholder="Fee, UGX" onChange={(e) => setRow(row.key, { fee: e.target.value })} className={input} />
                  <button type="button" aria-label={`Remove ${row.name || "this location"}`} onClick={() => change({ rows: form.rows.filter((r) => r.key !== row.key) })} className="grid size-11 place-items-center rounded-full text-muted hover:bg-soft hover:text-offer"><Trash2 className="size-5" /></button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" disabled={form.rows.length >= MAX_AREAS} className={button.plain} onClick={() => change({ rows: [...form.rows, { key: nextKey.current++, name: "", fee: "" }] })}>
            <Plus className="size-4" aria-hidden="true" /> Add location
          </button>
        </Panel>
      </div>
      <div className="sticky bottom-0 mt-3 flex flex-wrap items-center justify-end gap-x-4 gap-y-2 rounded-t-2xl bg-white px-5 py-3 ring-1 ring-line">
        <p role={message.error ? "alert" : "status"} className={`min-w-0 flex-1 font-semibold ${message.error ? "text-offer" : "text-brand"}`}>{message.text}</p>
        <button type="submit" disabled={busy || !changed} className={button.primary}>{busy ? "Saving" : "Save changes"}</button>
      </div>
    </form>
  );
}
