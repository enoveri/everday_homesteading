import type { Product, ProductOption } from "./types";

/** Colours are the option with this name, so they work like sizes in the basket. */
const COLOUR = "Colour";

export const MAX_COLOURS = 12;

/** Offered as one-tap choices in the studio. Any other name can be typed in. */
export const PALETTE: Record<string, string> = {
  Black: "#1b1b1b",
  White: "#ffffff",
  Grey: "#8a8d91",
  Silver: "#c9ccd1",
  Gold: "#d4a93a",
  Red: "#c8202f",
  Maroon: "#6e1a2b",
  Pink: "#ef8fb1",
  Orange: "#ee7a1f",
  Yellow: "#f4cd2a",
  Green: "#2f8a4c",
  Blue: "#2563c4",
  Navy: "#1c2a52",
  Purple: "#6f45a8",
  Brown: "#70452b",
  Beige: "#dcc7a3",
};
const OTHERS: Record<string, string> = { "Off-white": "#f5f0e3", Cream: "#f6ebcd", "Space grey": "#55585d", Starlight: "#f0e9dc" };

const hexes = new Map(Object.entries({ ...PALETTE, ...OTHERS }).map(([name, hex]) => [name.toLowerCase(), hex]));

export const tidyColour = (name: string) => {
  const text = name.trim().replace(/\s+/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

/** "Blue and black" is one two-tone colour; shoppers can filter by either part. */
export const colourParts = (name: string) => name.split(/ and /i).map(tidyColour);

/** CSS background for a swatch, or null when the name isn't one we can draw. */
export function swatch(name: string) {
  const found = colourParts(name).flatMap((part) => hexes.get(part.toLowerCase()) ?? []);
  if (!found.length) return null;
  const step = 100 / found.length;
  return `linear-gradient(135deg, ${found.map((hex, i) => `${hex} ${i * step}% ${(i + 1) * step}%`).join(", ")})`;
}

export const isColour = (option: ProductOption) => option.name === COLOUR;

export const coloursOf = (product: Pick<Product, "options">) => product.options?.find(isColour)?.values ?? [];

export const withColours = (options: ProductOption[] | undefined, colours: string[]): ProductOption[] => [
  ...(colours.length ? [{ name: COLOUR, values: colours }] : []),
  ...(options ?? []).filter((o) => !isColour(o)),
];
