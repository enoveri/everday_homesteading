# Everyday Homesteading

Online store and admin studio, built with Next.js 16, React 19 and Tailwind 4.

```bash
npm install
npm run dev
```

- Shop: http://localhost:3000
- Studio: http://localhost:3000/studio

## Checks

```bash
npx eslint src
npx tsc --noEmit
npm run build
```

## Status

This is the design phase. Products and stock live in Neon once
`DATABASE_URL` is set and `npm run db:setup` has run; without it the shop uses the
samples in `src/lib/products.json`. The studio's orders, customers and finances are generated in `src/lib/studio/sample.ts`.
Baskets and edits to that sample data are kept in the browser.

## Studio sign-in (temporary)

One shared test account, set by the variables in `.env.example`. Copy them to
`.env.local`. If they are missing, the studio stays locked. Replace this with
real accounts and server-side role checks before connecting real records.
