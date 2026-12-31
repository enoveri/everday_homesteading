"use client";

import { Plus, X } from "lucide-react";
import { MAX_COLOURS, PALETTE, tidyColour } from "@/lib/colours";
import { Swatch } from "../swatch";
import { button, input } from "./ui";

/** Adds typed text to the list unless it is empty, a repeat or one too many. */
export function addColour(colours: string[], typed: string) {
  const name = tidyColour(typed.replace(/\//g, " "));
  return !name || colours.includes(name) || colours.length >= MAX_COLOURS ? colours : [...colours, name];
}

export function ColourPicker({ colours, onChange, typed, onType }: { colours: string[]; onChange: (colours: string[]) => void; typed: string; onType: (text: string) => void }) {
  const chip = "inline-flex h-10 items-center gap-2 rounded-full bg-white px-3 text-sm font-semibold ring-1 ring-line hover:bg-soft disabled:opacity-40 aria-pressed:bg-soft aria-pressed:ring-2 aria-pressed:ring-ink";
  const add = () => {
    onChange(addColour(colours, typed));
    onType("");
  };
  return (
    <fieldset>
      <legend className="font-semibold">Colours available</legend>
      <p className="mb-2 text-sm text-muted">Shoppers choose one of these. Leave empty if colour doesn&apos;t matter.</p>
      <div className="flex flex-wrap gap-2">
        {Object.keys(PALETTE).map((name) => {
          const on = colours.includes(name);
          return (
            <button key={name} type="button" aria-pressed={on} disabled={!on && colours.length >= MAX_COLOURS} onClick={() => onChange(on ? colours.filter((c) => c !== name) : addColour(colours, name))} className={chip}>
              <Swatch name={name} /> {name}
            </button>
          );
        })}
        {colours.filter((c) => !(c in PALETTE)).map((name) => (
          <button key={name} type="button" aria-label={`Remove ${name}`} onClick={() => onChange(colours.filter((c) => c !== name))} className={`${chip} bg-soft ring-2 ring-ink`}>
            <Swatch name={name} /> {name} <X className="size-4" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          aria-label="Another colour"
          value={typed}
          maxLength={30}
          placeholder="Another, e.g. Red and white"
          onChange={(e) => onType(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // Enter adds the colour instead of saving the product.
            add();
          }}
          className={input}
        />
        <button type="button" onClick={add} className={button.plain}><Plus className="size-4" aria-hidden="true" /> Add</button>
      </div>
    </fieldset>
  );
}
