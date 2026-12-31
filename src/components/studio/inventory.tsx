"use client";

import { Download, ImagePlus, Minus, Plus, Search } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { departments, getDepartment } from "@/lib/catalogue";
import { coloursOf, withColours } from "@/lib/colours";
import { downloadCsv } from "@/lib/csv";
import { count, money, percent, short } from "@/lib/format";
import { shortDate } from "@/lib/studio/dates";
import { sum } from "@/lib/studio/metrics";
import { useInventory, useStudio } from "@/lib/studio/live";
import type { StockItem } from "@/lib/studio/types";
import type { DepartmentSlug } from "@/lib/types";
import { ColourPicker, addColour } from "./colour-picker";
import { Field, Nothing, PAGE, PageHead, Pager, Panel, Pill, Sheet, Tabs, Tile, button, input, td, th } from "./ui";

const stateOf = (p: StockItem) => (p.hidden ? "Hidden" : p.stock === 0 ? "Out" : p.stock <= p.reorderAt ? "Low" : "In stock");
const FILTERS = ["All", "In stock", "Low", "Out", "Hidden"] as const;

function Thumb({ product }: { product: StockItem }) {
  return (
    <span className="relative grid size-12 flex-none place-items-center overflow-hidden rounded-xl bg-white text-muted ring-1 ring-line">
      {product.images[0] ? <Image src={product.images[0]} alt="" fill sizes="48px" className="object-contain p-1" /> : <ImagePlus className="size-5" aria-hidden="true" />}
    </span>
  );
}

export function Inventory() {
  const { movements } = useStudio();
  const { products, error, adjust, save } = useInventory();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [department, setDepartment] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<StockItem | "new" | null>(null);

  const q = query.trim().toLowerCase();
  const found = products.filter((p) => (!department || p.department === department) && (!q || `${p.name} ${p.aisle} ${coloursOf(p).join(" ")}`.toLowerCase().includes(q)));
  const shown = found.filter((p) => filter === "All" || stateOf(p) === filter);
  const start = Math.min(page, Math.max(0, Math.ceil(shown.length / PAGE) - 1));
  const live = products.filter((p) => !p.hidden);

  return (
    <>
      <PageHead title="Inventory">
        <button
          type="button"
          className={button.plain}
          onClick={() =>
            downloadCsv("inventory.csv", ["Product", "Department", "Unit", "Colours", "Stock", "Reorder at", "Cost UGX", "Price UGX", "Status"],
              shown.map((p) => [p.name, getDepartment(p.department)?.name ?? "", p.unit, coloursOf(p).join(", "), p.stock, p.reorderAt, p.cost, p.price, stateOf(p)]))
          }
        >
          <Download className="size-4" aria-hidden="true" /> Export
        </button>
        <button type="button" className={button.primary} onClick={() => setEditing("new")}><Plus className="size-4" aria-hidden="true" /> Add product</button>
      </PageHead>
      <p role="alert" className="font-semibold text-offer">{error}</p>
      <div className="mb-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Tile label="Products on sale" value={count(live.length)} />
        <Tile label="Stock value at cost" value={`UGX ${short(sum(products.map((p) => p.cost * p.stock)))}`} />
        <Tile label="Running low" value={count(live.filter((p) => stateOf(p) === "Low").length)} />
        <Tile label="Out of stock" value={count(live.filter((p) => p.stock === 0).length)} />
      </div>
      <section className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        <div className="flex flex-col gap-2 border-b border-line p-3 xl:flex-row xl:items-center">
          <Tabs label="Stock level" value={filter} onChange={(f) => { setFilter(f); setPage(0); }} options={FILTERS.map((f) => ({ value: f, label: f, count: f === "All" ? found.length : found.filter((p) => stateOf(p) === f).length }))} />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row xl:justify-end">
            <label className="sm:w-52"><span className="sr-only">Department</span>
              <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(0); }} className={input}>
                <option value="">All departments</option>
                {departments.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
              </select>
            </label>
            <label className="relative sm:w-64"><span className="sr-only">Search products</span>
              <Search className="absolute left-3 top-3.5 size-4 text-muted" aria-hidden="true" />
              <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} placeholder="Search products" className={`${input} pl-9`} />
            </label>
          </div>
        </div>
        {shown.length ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line">
                <tr>
                  <th className={th}>Product</th>
                  <th className={`${th} hidden md:table-cell`}>Status</th>
                  <th className={`${th} !text-center`}>Stock</th>
                  <th className={`${th} hidden text-right sm:table-cell`}>Price</th>
                  <th className={`${th} hidden text-right lg:table-cell`}>Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.slice(start * PAGE, (start + 1) * PAGE).map((p) => (
                  <tr key={p.slug} className="hover:bg-soft/60">
                    <td className={td}>
                      <div className="flex items-center gap-3">
                        <Thumb product={p} />
                        <div className="min-w-0">
                          <button type="button" onClick={() => setEditing(p)} className="text-left font-semibold underline-offset-4 hover:underline">{p.name}</button>
                          <p className="text-sm text-muted">{getDepartment(p.department)?.name}, {p.unit}</p>
                          {coloursOf(p).length > 0 && <p className="text-sm text-muted">{coloursOf(p).join(", ")}</p>}
                          <span className="md:hidden"><Pill>{stateOf(p)}</Pill></span>
                        </div>
                      </div>
                    </td>
                    <td className={`${td} hidden md:table-cell`}><Pill>{stateOf(p)}</Pill></td>
                    <td className={td}>
                      <div className="mx-auto flex w-fit items-center rounded-xl ring-1 ring-line">
                        <button type="button" disabled={!p.stock} aria-label={`Take one ${p.name} out of stock`} onClick={() => adjust(p.slug, -1)} className="grid size-10 place-items-center rounded-l-xl hover:bg-soft disabled:opacity-40"><Minus className="size-4" /></button>
                        <span className="w-10 text-center font-bold tabular-nums">{p.stock}</span>
                        <button type="button" aria-label={`Add one ${p.name} to stock`} onClick={() => adjust(p.slug, 1)} className="grid size-10 place-items-center rounded-r-xl hover:bg-soft"><Plus className="size-4" /></button>
                      </div>
                    </td>
                    <td className={`${td} hidden whitespace-nowrap text-right tabular-nums sm:table-cell`}>
                      <span className="font-semibold">{money(p.price)}</span>
                      {!!p.was && <p className="text-sm text-muted"><s>{money(p.was)}</s></p>}
                    </td>
                    <td className={`${td} hidden text-right tabular-nums lg:table-cell`}>{percent((p.price - p.cost) / p.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Nothing>No products match these filters.</Nothing>
        )}
        <Pager page={start} total={shown.length} onPage={setPage} />
      </section>
      <Panel title="Stock movements" note="Latest 10 changes" className="mt-3" flush>
        <ul className="divide-y divide-line border-t border-line">
          {movements.slice(0, 10).map((m) => (
            <li key={m.id} className="flex items-center gap-4 px-5 py-3">
              <span className={`w-12 text-right font-bold tabular-nums ${m.change > 0 ? "text-brand" : "text-offer"}`}>{m.change > 0 ? "+" : "−"}{Math.abs(m.change)}</span>
              <span className="min-w-0 flex-1"><span className="font-semibold">{m.name}</span><span className="block text-sm text-muted">{m.reason}</span></span>
              <span className="whitespace-nowrap text-sm text-muted">{shortDate(m.date)}</span>
            </li>
          ))}
        </ul>
      </Panel>
      {editing && <ProductSheet save={save} product={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

/** Shrinks an uploaded photo so it fits in browser storage. */
async function readPhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.8);
}

type Save = ReturnType<typeof useInventory>["save"];

function ProductSheet({ product, save, onClose }: { product: StockItem | null; save: Save; onClose: () => void }) {
  const [saving, setSaving] = useState(false);
  const [images, setImages] = useState(product?.images ?? []);
  const [colours, setColours] = useState(() => (product ? coloursOf(product) : []));
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const number = { type: "number", min: 0, step: 1, required: true, inputMode: "numeric" as const, className: input };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const value = (name: string) => Math.round(Number(form.get(name)));
    const price = value("price");
    const was = text("was") ? value("was") : undefined;
    if (!text("name")) return setError("Give the product a name.");
    if (was !== undefined && was !== 0 && was <= price) return setError("The price before the offer must be higher than the price now.");
    setSaving(true);
    const failed = await save(product, {
      name: text("name"),
      department: text("department") as DepartmentSlug,
      aisle: text("aisle") || "General",
      unit: text("unit") || "1 piece",
      description: text("description"),
      price,
      was: was || undefined,
      cost: value("cost"),
      stock: value("stock"),
      reorderAt: value("reorderAt"),
      hidden: form.get("live") !== "on",
      images,
      // Includes a colour that was typed but not added yet.
      options: withColours(product?.options, addColour(colours, typed)),
    });
    setSaving(false);
    if (failed) return setError(failed);
    onClose();
  }

  return (
    <Sheet title={product ? "Edit product" : "Add product"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-1 flex-col gap-5">
        <div className="flex items-center gap-4">
          <span className="relative grid size-24 flex-none place-items-center overflow-hidden rounded-2xl text-muted ring-1 ring-line">
            {images[0] ? <Image src={images[0]} alt="" fill sizes="96px" className="object-contain p-2" /> : <ImagePlus className="size-7" aria-hidden="true" />}
          </span>
          <Field label="Main photo" hint="A cut-out on a plain background looks best.">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="w-full text-sm file:mr-3 file:h-10 file:rounded-xl file:border-0 file:bg-soft file:px-4 file:font-semibold"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const photo = await readPhoto(file);
                  setImages((old) => [photo, ...old.slice(1)]);
                  setError("");
                } catch {
                  setError("That photo couldn't be read. Try a JPG, PNG or WebP file.");
                }
              }}
            />
          </Field>
        </div>
        <Field label="Name"><input name="name" required maxLength={90} defaultValue={product?.name} className={input} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Department">
            <select name="department" defaultValue={product?.department} className={input}>{departments.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select>
          </Field>
          <Field label="Aisle"><input name="aisle" defaultValue={product?.aisle} maxLength={40} className={input} /></Field>
          <Field label="Pack size or unit"><input name="unit" defaultValue={product?.unit} maxLength={30} placeholder="1 piece" className={input} /></Field>
          <Field label="Cost to you (UGX)"><input name="cost" defaultValue={product?.cost} {...number} /></Field>
          <Field label="Price now (UGX)"><input name="price" defaultValue={product?.price} {...number} min={1} /></Field>
          <Field label="Price before offer (UGX)" hint="Leave empty if not on offer."><input name="was" defaultValue={product?.was || ""} {...number} required={false} /></Field>
          <Field label="In stock"><input name="stock" defaultValue={product?.stock ?? 0} {...number} /></Field>
          <Field label="Reorder at"><input name="reorderAt" defaultValue={product?.reorderAt ?? 10} {...number} /></Field>
        </div>
        <ColourPicker colours={colours} onChange={setColours} typed={typed} onType={setTyped} />
        <Field label="Description"><textarea name="description" rows={4} maxLength={600} defaultValue={product?.description} className={`${input} h-auto py-2`} /></Field>
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="live" defaultChecked={!product?.hidden} className="size-5 accent-brand" /> Show in the shop</label>
        <p role="alert" className="font-semibold text-offer">{error}</p>
        <div className="mt-auto flex gap-2">
          <button type="submit" disabled={saving} className={`${button.primary} flex-1`}>{saving ? "Saving" : product ? "Save changes" : "Add product"}</button>
          <button type="button" className={button.plain} onClick={onClose}>Close</button>
        </div>
      </form>
    </Sheet>
  );
}
