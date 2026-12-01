<div align="center">

<img src="https://img.icons8.com/3d-fluency/94/pill.png" alt="PharmaNest BD" width="80" />

# PharmaNest BD

### Bangladesh's Full-Stack Online Pharmacy Platform

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vercel](https://img.shields.io/badge/Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/)

A production-ready pharmacy e-commerce platform with **prescription validation**, **mobile wallet payments** (bKash, Nagad, Rocket), **Bangla language support**, and a complete **admin dashboard** — purpose-built for the Bangladesh market.

[Live Demo](https://pharma-nest-bd.vercel.app) &nbsp;&middot;&nbsp; [API Docs](API.md) &nbsp;&middot;&nbsp; [Report Bug](../../issues)

</div>

---

## Why This Project?

Most e-commerce templates are generic. PharmaNest BD solves **real problems specific to Bangladesh's pharmacy industry**:

- **Prescription workflow** — customers upload prescriptions, pharmacists review and approve before Rx medicines are dispensed
- **Bangladesh address system** — Division > District > Upazila > Postcode, not a generic address form
- **Mobile wallet payments** — bKash, Nagad, Rocket with manual verification (how BD pharmacies actually operate)
- **Bangla language toggle** — full UI translation for accessibility across demographics
- **DGDA compliance** — built with pharmacy licensing and regulatory requirements in mind

---

## Key Features

<table>
<tr>
<td width="50%">

**Customer Experience**
- Full-text medicine search by name, brand, or generic name
- Advanced filters (category, price, manufacturer, Rx/OTC)
- Prescription upload with pharmacist review workflow
- Prescription refill requests from order history
- Cart, wishlist, and multiple saved addresses
- Order tracking with status timeline
- Product reviews and star ratings
- Coupon/promo code system at checkout
- Downloadable order invoices (PDF)
- In-app notifications (orders, prescriptions, promos)
- WhatsApp live chat support
- Bangla / English language toggle

</td>
<td width="50%">

**Admin Dashboard**
- Revenue analytics and order metrics
- Product and category management (full CRUD)
- Prescription review, approve/reject with notes
- Payment verification system
- Customer management and search
- Order status management with timeline
- Store settings (delivery charges, merchant numbers)
- Low stock alerts

**Technical**
- 40+ RESTful API endpoints
- JWT auth with HTTP-only cookies
- Role-based access control
- Zod schema validation
- Responsive design (mobile-first)
- Dark mode support

</td>
</tr>
</table>

---

## Tech Stack

| Layer | Technology |
|:------|:-----------|
| **Framework** | Next.js (App Router, Turbopack) |
| **Language** | TypeScript |
| **Database** | PostgreSQL + Prisma ORM |
| **Styling** | Tailwind CSS |
| **Auth** | JWT + bcryptjs |
| **Validation** | Zod |
| **State** | Zustand |
| **Forms** | React Hook Form |
| **i18n** | Custom translation system (EN/BN) |
| **Hosting** | Vercel |

---

## Architecture / demo mode

**Read this first.** The public demo is a front-end showcase, and most of its data runs in your browser:

- **Real backend today:** authentication only (register, login, session cookie) uses the Next.js API routes and PostgreSQL.
- **Browser-only today:** the catalog, cart, wishlist, addresses, orders, prescriptions, payments and the admin dashboard read and write `localStorage`, seeded on first load from `src/lib/mock`. Orders, stock changes and admin actions therefore exist only in the browser that made them.
- **API is being wired:** the 40 Prisma-backed routes under `src/app/api` and the database schema exist, but the UI does not call them yet. They are being hardened and connected one area at a time, starting with the catalog. Until then, treat [API.md](API.md) as the intended contract.
- **Code layout:** the UI talks to `src/services`, which call `src/repositories`. Each repository has a `local` (browser) implementation and, for auth, an `api` one; moving an area onto the API means swapping its repository.

The work queue is in `docs/tasks.md`.

### Data model

```
┌──────────────┐       ┌──────────────┐       ┌───────────────────┐
│     User     │──────<│   CartItem   │       │    Category        │
│              │──────<│ WishlistItem │       │  (self-referential │
│  - customer  │──────<│   Address    │       │   parent/children) │
│  - admin     │──────<│    Order     │       └─────────┬─────────┘
│              │──────<│ Prescription │                 │
│              │──────<│   Payment    │       ┌─────────┴─────────┐
└──────────────┘       └──────────────┘       │     Product        │
                                              │  - medicine info   │
┌──────────────┐       ┌──────────────┐       │  - pricing/stock   │
│    Order     │──────<│  OrderItem   │<──────│  - Rx required?    │
│              │──────<│OrderStatusLog│       └───────────────────┘
│              │──────<│   Payment    │
└──────────────┘       └──────────────┘       ┌───────────────────┐
                                              │   StoreSetting     │
                                              │   (single record)  │
                                              └───────────────────┘
```

> 12 models, 5 enums &mdash; see [`prisma/schema.prisma`](prisma/schema.prisma) for full details

```
pharma-nest-bd/
├── prisma/             # Database schema, migrations, seed data
├── src/
│   ├── app/            # Next.js pages + 40 API routes
│   ├── components/     # Reusable UI components
│   ├── features/       # Feature-specific page content
│   ├── lib/            # Auth, DB, validators, i18n, utilities
│   ├── services/       # Business logic layer
│   ├── repositories/   # Data access layer (swappable local/API)
│   ├── store/          # Zustand state management
│   └── types/          # TypeScript type definitions
└── public/             # Static assets
```

---

## Order & Payment Flow

```
  Customer                                     Admin
  ────────                                     ─────

  1. Browse & search products
  2. Add to cart + apply coupon
  3. Checkout (select address + payment)
  4. Place order ───────────────────────────────────────┐
           │                                            │
           ├── Rx items? ── YES ──> Prescription review │
           │                           │                │
           │                  Admin approves/rejects ───┘
           │
  5. Submit payment (bKash/Nagad/Rocket/COD)
           │                           │
           │                  Admin verifies payment ───┘
           │
  6. Track: pending > approved > processing > packed
              > shipped > out_for_delivery > delivered
```

---

## Quick Start

```bash
# 1. Clone & install
git clone https://github.com/tanjilahmed12345/pharma-nest-bd.git
cd pharma-nest-bd
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env: set DATABASE_URL and a JWT_SECRET of 32+ characters

# 3. Set up the database (needed for auth; run against a local/dev database only)
npm run db:migrate
npm run db:seed          # Optional: creates the demo users and store settings

# 4. Start developing
npm run dev              # Visit http://localhost:3000
```

`DATABASE_URL` is required by the API routes (`src/lib/db.ts` throws when it is missing), and `next build` needs both variables set (dummy values are fine for a build). The catalog and shop data come from the browser seed, not from the database.

<details>
<summary><b>Environment variables</b></summary>

See [`.env.example`](.env.example) for placeholders.

| Variable | Required | Notes |
|:---------|:---------|:------|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `JWT_SECRET` | yes | 32+ random characters (`openssl rand -base64 48`) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | for seeding | Admin account created by `db:seed`; read by the seed script once task P02 lands |
| `NEXT_PUBLIC_API_URL` | no | Only used by the unused API client placeholder; defaults to `/api` |

Never commit `.env`.

</details>

<details>
<summary><b>All scripts</b></summary>

| Command | Description |
|:--------|:------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check with `tsc --noEmit` |
| `npm test` | Run all tests once (Vitest: `node` and `dom` projects) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed sample data |
| `npm run db:reset` | Reset DB (drop + migrate + seed) |

</details>

---

## Testing

```bash
npm test                          # everything, once
npx vitest run --project node     # pure modules only (*.test.ts)
npx vitest run --project dom      # component tests in happy-dom (*.dom.test.tsx)
npm run typecheck && npm run lint
```

Tests live next to the code. Current coverage is the checkout service, validators, utils and constants, and EN/BN translation parity, plus a DOM smoke test. API-route and end-to-end tests are not set up yet.

## Authentication and security notes

- **Session**: an httpOnly, SameSite=Lax cookie (`token`, HS256 JWT, 7 days) is the only session carrier. The token is never returned in a response body or stored in localStorage. `JWT_SECRET` is required; with no fallback, auth fails closed (HTTP 500 plus a server log) when it is unset.
- **Rate limits** (login, register, forgot-password) are an in-memory sliding window keyed by IP+email, plus a wider per-IP window. State is **per server instance**: on Vercel each warm serverless instance has its own counters and they reset on cold start, so treat it as a best-effort brake, not a global limit. A shared store (Redis/Upstash) would make it exact.
- **Access gate**: `src/proxy.ts` redirects visitors without a valid session cookie away from `/admin`, `/account` and `/checkout`. Roles are still enforced server-side by every API handler.
- **Headers**: CSP (self-only), HSTS, nosniff, Referrer-Policy, X-Frame-Options and Permissions-Policy are set in `next.config.ts`.
- **Seeding**: `npm run db:seed` creates the admin only from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, refuses `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true`, and never prints passwords. See `.env.example`.
- **Demo accounts**: there is no admin demo login. Two public demo *customers* exist only if you run `SEED_DEMO=true npm run db:seed` on a non-production database, and the login-page quick-fill buttons appear only if `NEXT_PUBLIC_DEMO_ACCOUNTS` is set at build time (see `.env.example`). On the live site, create your own account with Create Account.

---

## Deployment

1. Push to GitHub
2. Import on [vercel.com](https://vercel.com)
3. Add `DATABASE_URL` and `JWT_SECRET` to environment variables (see `.env.example`)
4. Deploy &mdash; `prisma generate` runs automatically

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes
4. Push and open a Pull Request

---

## License

MIT License &mdash; see [`LICENSE`](LICENSE) for details.

---

<div align="center">

**Built with care for Bangladesh**

[Next.js](https://nextjs.org/) &middot; [Prisma](https://prisma.io/) &middot; [Tailwind CSS](https://tailwindcss.com/) &middot; [Vercel](https://vercel.com/)

</div>
