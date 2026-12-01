# PharmaNest BD task queue

Source: three audits, 2026-12-01 (docs/specs/pn-audit-*.md). Statuses: PLANNED, IN_PROGRESS, IN_REVIEW, DONE, BLOCKED.
Pipeline per task: coder → qa/review → push. The owner granted full autonomy on 2026-12-01.

## Key facts
- Only auth uses the real API and Postgres. Catalog, cart, orders, prescriptions, payments and admin run on localStorage mocks seeded in the browser (src/repositories/index.ts, src/lib/mock).
- The Prisma API routes exist but are unused by the UI, and they are unsafe: client prices, Rx gate, mass assignment, FK IDOR, enumerable tracking.
- Live DB migrations and seeding need the owner, since we have no credentials. Schema-dependent code waits for their confirmation.
- Sitepins (CMS) commits to .sitepins/. Don't break it.

## Decisions (2026-12-01)
- Phase 1 ships immediately and needs no DB change: harden the API code, polish the UI, add generated pack illustrations, Bangla, features, tests.
- Phase 2 (held for the owner's DB step) moves the UI from localStorage onto the API one repository at a time, starting with the catalog, with the catalog seed moved into prisma/seed.ts.
- Product images: procedural SVG pack illustrations from product fields (dosage form, generic name, strength). No real brand photos or trademarks.
- Money stays Float for now; recompute server-side with rounding. Revisit in Phase 2.

## Phase 1A: Foundation and security (no schema change)
- P01 DONE Tooling: Vitest + happy-dom + testing-library (dev), `test`/`typecheck` scripts, fix all lint errors and warnings, CLAUDE.md, .env.example, README (live link, real architecture note).
- P02 DONE Secrets: remove the real-looking admin password from the client bundle and the login demo buttons (demo accounts get clearly demo-only passwords that never exist in the real DB); prisma/seed.ts reads admin credentials from env and refuses in production; JWT_SECRET required (no fallback), HS256 pinned; stop returning or storing the token in localStorage.
- P03 DONE API hardening:
  - orders: recompute prices, totals and the Rx flag from the DB in a $transaction with an atomic stock decrement; require an approved, owned prescription for Rx items; validate shipping/prescription ownership; random order numbers.
  - addresses, cart, payments and admin routes: strict zod allow-lists; transactionId unique check in code; payment amount checked against the order total; order and prescription status transition tables.
- P04 DONE Auth hardening: rate limits (in-memory per instance plus a DB-free fallback; note the limits), constant-time login, normalised email, server-side zod on register, tracking requires orderNumber + phone with no internal id, security headers in next.config.ts, a proxy.ts cookie gate for /admin, /account and /checkout.

- P05 DONE (open Low: seed-guard should require authority host AND ?host= local, ignore hostaddr) Review follow-ups:
  - Auth: an email-only rate-limit counter; trust x-forwarded-for only on Vercel; the seed refuses a non-local DATABASE_URL without a flag; raise the per-IP limits for shared carrier IPs.
  - P10: a slim SVG at minimal detail, an admin form edit test, https-only photos, the gallery keyed by product, and an alt helper.

## Phase 1B: UI polish and imagery
- P10 DONE Pack illustrations: `PackIllustration` SVG generator by dosage form (blister and carton, bottle, vial, tube, inhaler, sachet, spray), palette keyed by generic name, Rx tag, alt text, dark-mode aware; MedicineImage renders it; PDP gallery with 2-3 views; admin form picks form and colour.
- P11 DONE Design system pass: contrast tokens (muted-foreground, secondary), global :focus-visible, button variant hovers, 44px touch targets, tabular-nums prices, 16px mobile inputs, no dark-mode flash (inline script), brand wordmark/logo, OG metadata and per-page titles.
- P12 DONE (all page routes now dynamic: root layout reads pn_locale cookie) Bangla: Noto Sans Bengali / Hind Siliguri via next/font under html[lang=bn]; locale cookie so SSR lang is correct; translate every remaining surface (checkout, address with nameBn, cart, product info, filters, search, auth, orders, prescription, account, home sections, status labels, validators); en/bn key-parity test.
- P13 DONE (owner to confirm delivery/returns copy and DGDA number in src/lib/constants/storefront.ts) Home and header: a search-first header combobox (generic/brand badges, keyboard navigation, Esc), hero with search + delivery promise + Rx/call/WhatsApp CTAs, category rail, offers strip, shop by condition, trust cues (DGDA licence, pharmacist, return policy).
- P14 DONE (Phase 2: server delivery by district, stripsPerBox field) Product and cart features: strip/box pack selector with per-unit price; "same generic alternatives" block; Rx banner with an upload CTA on PDP and cart; "Deliver to" district chip with ETA and fee (bangladesh-geo); one shared computeTotals with a district fee table and real coupon application; Order on WhatsApp with cart context.
- P15 DONE (open: first page stored twice via imageUrl+pages; real file storage in P23) Prescription upload: an accessible file input (sr-only + focus ring), drag-drop, preview, type/size validation, and the demo stores a data URL thumbnail in localStorage until Phase 2.
- P16 DONE (signed-in 390px header verified in browser 2026-12-01, no overflow; open: align tracking order-number normaliser with API) Account and orders: Reorder button, order timeline polish, refill reminders (notification store), loading/empty/error states everywhere, checkout address-reset bug, TrxID guidance.
- P17 DONE Admin polish: empty states, confirm dialogs, mobile card tables, loading states.

- P18 DONE Review follow-ups:
  - adminOrderService transition test; useAdminAction pending set; quiet refresh errors become a toast; close the admin drawer at lg.
  - Shared Modal/Drawer focus trap and return; ConfirmDialog on admin prescriptions.
  - Store the prescription first page once; seed-guard hostaddr.

- P19 DONE (legal/FAQ Bangla needs a native-speaker read before launch) Bangla leftovers: payment-instructions-card + MERCHANT_INFO steps, checkout payment step Sender Number, address-card/address-selector, about/contact/faq/privacy/terms pages, page titles/metadata per locale, use-checkout step labels, bn component tests for checkout/cart, fresh bn screenshots.

## Phase 2: Real database (HELD for the owner's DB step)
- P20 BLOCKED (owner) part 1 pushed 2fba57c (migration + docs/db-runbook.md); part 2 held on local branch worktree-agent-a24dc12a18008b6da @ 8ba2571 (schema.prisma, seed, DB_SCHEMA_V2). Push part 2 ONLY after owner reports runbook steps 6-7; then owner sets DB_SCHEMA_V2=true. Migration: indexes, unique transactionId, order snapshot address fields, a sequence for order numbers; catalog seed in prisma/seed.ts (env-guarded).
- P21 PLANNED Catalog repository → API (server components for public catalog pages, generateMetadata).
- P22 PLANNED Addresses, cart, wishlist → API.
- P23 PLANNED Orders, prescriptions, payments → API (real file storage decision).
- P24 PLANNED Admin → API; delete the local repositories.
