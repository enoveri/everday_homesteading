// Creates the tables and, if there are no products yet, adds the sample catalogue.
// Run with: npm run db:setup
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing. Add it to .env.local first.");
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);
const file = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const statements = file("../db/schema.sql").split(/;\n(?:\n|$)/).filter((s) => s.trim());
await sql.transaction(statements.map((s) => sql.query(s)));

const [{ count }] = await sql`select count(*)::int as count from products`;
if (count) {
  console.log(`Tables ready. ${count} products already there, nothing added.`);
  process.exit(0);
}

const costShare = { beauty: 0.58, kitchen: 0.6, home: 0.62, fashion: 0.52, "shoes-bags": 0.55, electronics: 0.8, sports: 0.6 };
const products = JSON.parse(file("../src/lib/products.json"));
// Opening cost and stock are stand-ins until the real figures are entered.
const rows = products.map((p, i) => ({
  ...p,
  cost: Math.round((p.price * costShare[p.department]) / 100) * 100,
  stock: 12 + ((i * 7) % 40),
  reorder_at: p.price < 50_000 ? 15 : 5,
}));
// Reversed so the first sample product gets the highest position.
await sql.transaction(
  rows.reverse().map(
    (p) => sql`
      insert into products (slug, name, department, aisle, unit, description, price, was, cost, stock, reorder_at, rating, ratings, images, options)
      values (${p.slug}, ${p.name}, ${p.department}, ${p.aisle}, ${p.unit}, ${p.description}, ${p.price}, ${p.was ?? null}, ${p.cost}, ${p.stock}, ${p.reorder_at}, ${p.rating}, ${p.ratings}, ${JSON.stringify(p.images)}::jsonb, ${p.options ? JSON.stringify(p.options) : null}::jsonb)`,
  ),
);
console.log(`Tables ready. Added ${rows.length} sample products.`);
