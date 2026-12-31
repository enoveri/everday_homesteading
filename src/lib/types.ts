export type DepartmentSlug =
  | "beauty"
  | "kitchen"
  | "home"
  | "fashion"
  | "shoes-bags"
  | "electronics"
  | "sports";

export type Department = {
  slug: DepartmentSlug;
  name: string;
  blurb: string;
  /** Solid tile colour; always dark enough for white text. */
  color: string;
  /** Product slugs whose cut-outs illustrate the department, lead first. */
  picks: [string, string, string];
};

export type ProductOption = { name: string; values: string[] };

export type Product = {
  slug: string;
  name: string;
  department: DepartmentSlug;
  /** Sub-aisle, used as a filter on the department page. */
  aisle: string;
  /** Pack size or selling unit, e.g. "Pack of 6". */
  unit: string;
  /** Uganda shillings, whole numbers. */
  price: number;
  was?: number;
  rating: number;
  ratings: number;
  /** Cut-outs on transparent backgrounds, main view first. */
  images: string[];
  description: string;
  options?: ProductOption[];
  soldOut?: boolean;
};

/** A promotional banner drawn from product cut-outs on flat colour. */
export type Edit = {
  title: string;
  text: string;
  href: string;
  cta: string;
  color: string;
  images: string[];
};