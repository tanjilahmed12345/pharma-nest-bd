# PharmaNest BD architecture and code-quality audit

## Checks actually run
- `npm ci`: OK.
- `npx tsc --noEmit`: exit 0, no errors.
- `npm run lint`: 56 problems, 13 errors and 43 warnings.
  - react-hooks/set-state-in-effect (5): product-reviews.tsx:131, admin-products-content.tsx:34, search-page-content.tsx:30, use-checkout-preview.ts:17.
  - react-hooks/static-components (2): medicine-image.tsx:141 and :180.
  - no-explicit-any (6): admin-product-form.tsx:42/128/131, login-form.tsx:41, register-form.tsx:33, use-checkout.ts:198, use-order-tracking.ts:23.
  - The 43 warnings are unused imports and variables.
- `npm run build` with dummy DATABASE_URL and a 40-character JWT_SECRET: succeeds, 62 pages. Only a Node DEP0205 deprecation notice.
- Required env: DATABASE_URL (src/lib/db.ts:8 throws if missing). JWT_SECRET falls back to a hardcoded value (src/lib/auth.ts:7).

## HIGH

1. **The app has two disconnected backends.** (L)
   - Evidence: src/repositories/index.ts:24-34 wires only `authRepository` to the API. Every other repository (user, product, category, address, cart, wishlist, order, prescription, payment, settings) is `local*`, which reads and writes localStorage and seeds from src/lib/mock/seed-initializer.ts via `SeedInitializer` in the root layout.
   - All 40 Prisma-backed routes under src/app/api (except auth) are not called by any UI code. `src/lib/api/client.ts` and `endpoints.ts` are placeholders that nothing imports.
   - Impact: orders, stock, prescriptions and admin actions live only in each browser. The Postgres schema, migration, seed, API.md and README describe a system the UI does not use.
   - A DB-registered user (cuid id) logs in via the API but sees localStorage data keyed to seed ids such as `user-admin-1` (src/lib/mock/seeds/users.ts:5).
   - Fix: migrate repository by repository. Write `api/*.repository.ts` implementations behind the existing contracts, in this order: catalog, then address/cart/wishlist, then orders/checkout, then prescriptions/payments/admin. Delete the matching local repository and seed as each one moves. Move catalog reads to server components calling Prisma.

2. **The order and checkout API trusts client money and has no stock or lifecycle logic.** (M)
   - Evidence: src/app/api/orders/route.ts:41-70 takes `subtotal`, `deliveryCharge`, `discount` and `total` from the request body. It also takes item prices from the client.
   - Order number is `count()+1` (route.ts:50-51), which is racy. The unique constraint will turn a race into a 500.
   - Stock is never checked or decremented in the API. The only stock check is a UI warning in src/services/cart/index.ts:80.
   - There is no transaction, no `Prescription` linkage check for Rx items, and no payment-submission creation for wallet payments.
   - src/app/api/admin/orders/[id]/route.ts:70-91 accepts any `orderStatus` with no transition rules, and the order update and the log insert are not atomic.
   - Fix: add a server-side `placeOrder` in a `prisma.$transaction`. Recompute prices from the DB, `updateMany ... where stockQty >= n` for atomic decrement, and use a DB sequence for the order number. Add a transition table (pending to approved to ... to delivered, cancelled from early states only). Unit-test it first.

3. **Domain gaps: coupons, delivery fee, money type.** (M)
   - Coupons are validated (src/services/checkout/index.ts:118) but never applied. `couponCode` is stored (:92) and `total = subtotal + deliveryCharge` (:67) ignores it. `discount` only reflects the list-price vs sale-price difference. Coupons are hardcoded in code.
   - Delivery fee is the flat 60 Tk with free delivery from 500 (src/lib/constants/index.ts:9-10). There is no district-based fee, although the address form collects division, district and upazila.
   - The README says store settings hold delivery charges. The seed has `deliveryCharge: 60` (seeds/settings.ts:8), but checkout uses the constant, not the setting.
   - Money is `Float` in the schema (prisma/schema.prisma:204-207, 227-228), so rounding errors can accumulate.
   - Fix: move to Int (poisha) or `Decimal`. Add a `DeliveryZone` or `deliveryFeeByDistrict` setting and one shared `computeTotals()` used by both preview and place. Persist coupons in a table.

4. **There is no server-side route protection.** (S/M)
   - Evidence: there is no src/proxy.ts and no middleware. The admin and account pages are client components guarded by `useRequireAdmin` (src/hooks/use-require-admin.ts), which redirects after render. API routes do check roles with `requireAdmin`.
   - Fix: add a Next 16 `src/proxy.ts` (the middleware replacement) that checks the cookie for `/admin`, `/account` and `/checkout`. Keep the API checks.

## MEDIUM

5. **Client-heavy rendering and no SEO data.** (M)
   - 104 files are `'use client'`, including nearly all `page.tsx` files (account, admin, order-success, track-order). Public catalog pages (`/shop`, `/product/[slug]`) are client shells that fetch from localStorage in an effect.
   - Static pages export `metadata` (19 files), but the dynamic `/product/[slug]` and `/category/[slug]` pages have no `generateMetadata`. The build shows `/shop`, `/rx` and `/otc` as static (○).
   - Fix: after item 1, make catalog pages server components with `generateMetadata`. Keep interactive pieces (filters, cart) as small client islands.
   - Lint set-state-in-effect errors disappear with the move to server data. React Query or SWR would replace the hand-rolled fetch effects.

6. **No images are rendered, and the seed references missing files.** (S)
   - `next/image` and `<img>` are used nowhere. Products render lucide icons via medicine-image.tsx.
   - Seeds reference `/images/products/*.jpg` (seeds/products.ts:20, 49, 78), but `public/images` does not exist.
   - Fix: when real photos arrive, use `next/image` with `remotePatterns` in next.config.ts (currently empty). Drop the dead paths until then.

7. **The Bangla i18n mechanism is partial and client-only.** (M)
   - src/lib/i18n/translations.ts has about 225 keys in typed en/bn pairs. That is a good basis.
   - Only 34 files call `useTranslation`, mostly layout, home, catalog and cart. Checkout, auth forms, orders, prescriptions, admin, validators (src/lib/validators/index.ts) and the constants label maps (ORDER_STATUS_LABELS and similar in src/lib/constants/index.ts) are English-only. Service error strings are hardcoded, for example "Cart is empty".
   - The locale lives in a Zustand store and localStorage. `<html lang="en">` is set server-side (src/app/layout.tsx), so it flashes English on first paint.
   - Only the Geist latin subset is loaded, so there is no Bangla web font.
   - Fix: add a `Noto Sans Bengali` or `Hind Siliguri` font via `next/font`. Store the locale in a cookie and read it in the root layout. Convert the label maps to translation keys. Add a test that every key has bn.

8. **There are duplicated and unused layers.** (M)
   - Each service is a thin pass-through to a repository. See `catalogService` (services/catalog/index.ts:1-50).
   - `repositories/interfaces/index.ts` is a "backward compat" re-export of `contracts`.
   - The `features/*/components` and `components/*` split is unclear. Both hold page content.
   - After the migration in item 1, one layer is enough: server functions that call Prisma, plus a client fetch layer where needed.
   - Delete `repositories/interfaces`, `lib/api/client.ts` (unused), and `/lib/mock` once nothing reads it.

9. **The schema has no secondary indexes.** (S)
   - prisma/schema.prisma has only unique indexes. `orders.userId`, `orders.orderStatus`, `products.categoryId`, `products.isActive` and `order_items.orderId` have none.
   - The admin dashboard route (src/app/api/admin/dashboard/route.ts:34-38) loads orders with `include`, so it is a likely N+1 or over-fetch spot.
   - Fix: add `@@index` entries and a new migration.

10. **The seed and migration cover users and settings only.** (S)
    - prisma/seed.ts creates 3 users and store settings. It does not create categories or products, although the mock seeds have them.
    - The admin password is hardcoded and printed in the console log (seed.ts:13, 26).
    - Migration vs schema: I found no drift. The 12 tables, 5 enums and 6 unique indexes in the init migration match the schema. This was a manual comparison, not `migrate diff`, which needs a database.

## LOW

11. **README and env.** (S)
    - The "Live Demo" link is `#` (README.md:18).
    - There is no `.env.example` (`.env*` is gitignored). The README env block (lines 190-191) lists only 2 variables and says `JWT_SECRET="your-secret-key"`.
    - Fix: add `.env.example`, make JWT_SECRET required, and note the Next 16 `proxy.ts` requirement. Remove the placeholder link.

12. **Lint and cleanup.** (S)
    - Clear the 13 errors and 43 warnings listed above.
    - src/lib/db.ts:12 says "Lazy initialization" but the client is created eagerly at import.

13. **Next 16 compliance is good.** Route handlers and pages await `params` as a Promise (checked in the admin order routes). `next/headers` `cookies()` is awaited. No deprecated config.

## Testing (nothing exists)
Recommended setup: Vitest, `@testing-library/react` and jsdom for hooks, with `vitest.config.ts` using the `@/` alias. Add `npm test` and a CI step. Effort: S for setup.

First modules to test, in order:
1. A pure `computeTotals` (delivery fee, coupon, discount).
2. The order status transition table.
3. `validateCoupon`.
4. Prescription approval to order advance (admin-prescription.service.ts:17-40).
5. Zod validators.
6. i18n key parity (en and bn).
7. Later: API route handlers against a test Postgres (Testcontainers) for placeOrder and the stock race.

## Sitepins
Nothing recommended here touches `.sitepins/`. The proposed changes stay in src, prisma and docs.
