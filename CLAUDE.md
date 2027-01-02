# Everyday Homesteading

Online supermarket for Uganda (prices in whole UGX) with an admin studio at `/studio`. No garden products or food.
Next.js 16 (Cache Components), React 19, Tailwind 4, Neon Postgres, hosted on Vercel. Use npm.

## Rules
- This repository is public. Never commit, print or paste `.env*` values. Names are in `.env.example`.
- Don't commit or push unless asked. Work on a feature branch, never directly on `main`.
- `design-phase` has been Vercel's production branch: pushing to it updates the live site. Check before pushing.
- Before saying a change is done, run `npx eslint src`, `npx tsc --noEmit` and `npm run build`.
- Keep changes small, reuse what is there, and explain briefly.

## How it fits together
- `src/lib/db.ts` reads products from Neon. Without `DATABASE_URL` the app uses `src/lib/products.json`, so it builds and runs with no secrets.
- `src/lib/studio/inventory-actions.ts` holds the server actions. Every studio action starts with `allow(permission)` and every studio page with `requirePage(permission)` (`src/lib/studio/guard.ts`).
- Product pages are cached with the `products` tag. After a change, the first visit can still show the old page.
- Colours are the product option named "Colour" (`src/lib/colours.ts`), stored with sizes in `products.options`.
- Checkout: `src/lib/checkout-actions.ts` saves an order and takes its stock in one statement. Prices come from the database, never the browser.
- Customers follow an order at `/orders/[token]`. The link is the only key, so never log or list tokens.
- Mobile money isn't automatic: customers send it, staff check it arrived and press "Payment received" in the studio. 
- Payment numbers, contact details and delivery fees by location are set at `/studio/settings` and stored in `shop_settings` (`src/lib/settings.ts`). Everything there is public. Places not listed have their fee agreed by phone.
- After changing `db/schema.sql`, run `npm run db:setup` on the database before deploying code that needs it.
- Staff sign in with their own accounts (`staff` table). The CEO is above the App Manager and Technical Support, then the other roles. Default access per role is in `src/lib/studio/access.ts`; the CEO can choose different access for one person (`staff.access`, null means defaults). Only the CEO manages the team, under Users, Team, which makes a one-time `/join/[token]` link.
- The CEO signs up with the `CEO_EMAIL` address at `/sign-in/link`, which emails a link. Nobody can be made CEO from the studio. The same page resets forgotten passwords (`src/lib/studio/link-actions.ts`).
- Customers can sign in with Google (button on `/sign-in`, One Tap on shop pages). `src/lib/customer.ts` holds the session and `customer-actions.ts` checks Google's token. It is separate from staff sign-in: own `customers` table and cookie. Needs `GOOGLE_CLIENT_ID` at build time; ordering as a guest always works.
- New orders are announced by email (Resend) and browser push (`src/lib/studio/notify.ts`, `public/studio-sw.js`) to staff whose role handles orders. Each person sets theirs under My account.
- The shop and the studio install as two separate apps (`public/*.webmanifest`, `src/lib/install.ts`). `public/shop-sw.js` only shows the offline page and never stores shop pages.
- Sales figures, customers and finances in the studio are still samples (`src/lib/studio/sample.ts`).
- The shared login from the `STUDIO_TEST_` variables is refused once the CEO has an active account.

## Still to do
1. Automatic mobile money through a payment provider.
2. Connect Vercel previews to a separate Neon branch, so testing can't change the real shop.
3. Real sales figures, customers and finances in the studio.
