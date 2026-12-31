import data from "./products.json";
import type { Department, Edit, Product } from "./types";

/**
 * Sample catalogue for the design phase. Pages only use the functions and
 * lists exported here, so Neon queries can replace them later.
 */
export const products = data as Product[];

export const departments: Department[] = [
  { slug: "beauty", name: "Beauty", blurb: "Make-up, fragrance and body care", color: "#b02c57", picks: ["gucci-bloom-eau-de-parfum", "red-lipstick", "eyeshadow-palette-with-mirror"] },
  { slug: "kitchen", name: "Kitchen", blurb: "Pans, tools and appliances", color: "#0f6b70", picks: ["steel-pot-with-glass-lid", "frying-pan", "blender"] },
  { slug: "home", name: "Home", blurb: "Furniture, decor and household basics", color: "#6d4a30", picks: ["table-lamp", "upholstered-sofa", "family-tree-photo-frame"] },
  { slug: "fashion", name: "Fashion", blurb: "Shirts, dresses and accessories", color: "#4b3f94", picks: ["blue-and-black-check-shirt", "tartan-dress", "classic-sunglasses"] },
  { slug: "shoes-bags", name: "Shoes & bags", blurb: "Trainers, heels and handbags", color: "#7d2a44", picks: ["off-white-and-red-sneakers", "blue-handbag", "red-shoes"] },
  { slug: "electronics", name: "Electronics", blurb: "Phones, laptops and sound", color: "#1f2d52", picks: ["airpods-max-silver", "iphone-13-pro", "macbook-pro-14-inch"] },
  { slug: "sports", name: "Sports", blurb: "Balls, bats and rackets", color: "#b93a0b", picks: ["football", "tennis-racket", "basketball"] },
];

const index = new Map(products.map((p) => [p.slug, p]));

export const getProduct = (slug: string) => index.get(slug);
export const getDepartment = (slug: string) => departments.find((d) => d.slug === slug);
export const byDepartment = (slug: string) => products.filter((p) => p.department === slug);
export const offers = products.filter((p) => p.was);

/** The option a quick-add uses: the first value of each choice. */
export const defaultOption = (product: Product) =>
  (product.options ?? []).map((o) => o.values[0]).join(" / ");

const list = (...slugs: string[]) => slugs.flatMap((s) => index.get(s) ?? []);
const pictures = (...slugs: string[]) => list(...slugs).map((p) => p.images[0]);

export const departmentPictures = (d: Department) => pictures(...d.picks);

export const offerPictures = pictures("frying-pan", "table-lamp", "football");

export const essentials = list(
  "tissue-box", "leaf-scented-hand-soap", "body-and-face-lotion", "shea-butter-body-wash", "frying-pan", "lunch-box",
  "chopping-board", "dinner-plate", "drinking-glass", "kitchen-knife", "table-lamp", "iphone-charger",
);

export const heroSlides: Edit[] = [
  { title: "Everything, in one basket", text: "New sneakers, better sound and the pan you've been after.", href: "/departments", cta: "Shop all departments", color: "#366c4c", images: pictures("table-lamp", "off-white-and-red-sneakers", "airpods-max-silver", "football", "steel-pot-with-glass-lid") },
  { title: "Step out in style", text: "Trainers, handbags and shades.", href: "/departments/shoes-bags", cta: "Shop shoes and bags", color: "#7d2a44", images: pictures("off-white-and-red-sneakers", "blue-handbag", "classic-sunglasses", "red-shoes", "leather-handbag") },
  { title: "Kit out the kitchen", text: "Pots, pans and small appliances.", href: "/departments/kitchen", cta: "Shop kitchen", color: "#0f6b70", images: pictures("frying-pan", "blender", "steel-pot-with-glass-lid", "citrus-squeezer", "microwave-oven") },
];

export const edits: Edit[] = [
  { title: "Game day", text: "Footballs, rackets and trainers", href: "/departments/sports", cta: "", color: "#b93a0b", images: pictures("football", "tennis-racket", "basketball") },
  { title: "Dress up", text: "Dresses, shirts and shades", href: "/departments/fashion", cta: "", color: "#4b3f94", images: pictures("tartan-dress", "classic-sunglasses", "blue-and-black-check-shirt") },
  { title: "Sound on", text: "Headphones and speakers", href: "/departments/electronics", cta: "", color: "#1f2d52", images: pictures("airpods-max-silver", "echo-plus-speaker", "beats-flex-wireless-earphones") },
];

export function searchProducts(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return products;
  return products.filter((p) => {
    const text = [p.name, p.aisle, getDepartment(p.department)?.name, p.description].join(" ").toLowerCase();
    return words.every((w) => text.includes(w) || (w.length > 3 && w.endsWith("s") && text.includes(w.slice(0, -1))));
  });
}