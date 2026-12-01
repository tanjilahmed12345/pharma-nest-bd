# Database runbook: Phase 2 preparation (P20)

For the owner. Written so you can follow it without database experience. It applies one migration
(`20261202090000_phase2_db_prep`) to the live PostgreSQL database, then optionally loads the catalog.

**NEVER run `prisma db push`, `prisma migrate dev`, `npm run db:migrate` or `npm run db:reset` against the
production database.** They can reset or rewrite data. The only Prisma command that changes the live schema
in this runbook is `npx prisma migrate deploy`.

**What the migration does (all additive):** adds 12 indexes plus 1 unique index (so a payment transaction ID
can be used only once), new empty columns (order address snapshot, product pack fields, Bangla names), and
copies each existing order's address into its snapshot columns. It does **not** delete, rename or change
any existing column or row, and it does **not** change money columns.

**What it does to the running site:** nothing visible. The site that is deployed today keeps working before,
during and after (checked on a throwaway database, see "How this was tested" at the end). While the migration
runs, reads and writes to those tables pause for a few seconds; the tables are small, so expect seconds, not
minutes. If a table is too busy to be locked within 5 seconds, the migration stops by itself and changes
nothing (see "If something goes wrong").

## Three golden rules

1. **STOP on any error.** Do not retry, do not try a different command "to see". Copy the full error text
   (without the connection string) and send it to us.
2. **Never run a command twice in a row "just in case".** Each command below says what a good result looks like.
3. **Never paste `DATABASE_URL` anywhere** (chat, screenshots, tickets). It contains the database password.

## 0. Before you start

- Pick a quiet time. Nothing needs to be switched off.
- You need: a terminal in a checkout of the branch we give you (it contains the folder
  `prisma/migrations/20261202090000_phase2_db_prep`), `npm install` already done, and the database
  connection string.
- Use the **direct (non-pooled)** connection string if your provider offers both. In Neon it is the one
  without `-pooler` in the host name; in Vercel Postgres it is `POSTGRES_URL_NON_POOLING`. Pooled connections
  can make migrations time out.

## 1. Back up first (mandatory)

Choose one and **wait until it finishes**:

- **Neon console (preferred):** open the project, then Branches, and create a branch from the main branch
  (a point-in-time copy). Note the branch name and the time. Neon's point-in-time restore can then bring the
  main branch back to just before this time if needed. Check that your plan's restore window covers today.
  (Vercel Storage shows the same Neon database; do it in the Neon console.)
- **Or `pg_dump`** (needs PostgreSQL client tools whose version is **the same as or newer than the server's**;
  an older client refuses to dump a newer server):
  ```bash
  pg_dump --version                       # compare with the server version shown in the Neon console
  pg_dump "$DATABASE_URL" --format=custom --file=pharmanest-before-p20.dump
  ls -lh pharmanest-before-p20.dump      # must be more than a few KB
  ```
  Keep that file safe; do not commit it. (Run step 2 first so `$DATABASE_URL` is set.)

Do not continue until you have a backup you could restore from.

## 2. Point your terminal at the database

```bash
export DATABASE_URL='paste-the-connection-string-here'
```
This lasts only for this terminal window. Close the window when you are done.

Check you are pointing at the right server. This prints only the host name, never the password:

```bash
node -e "console.log(new URL(process.env.DATABASE_URL).host)"
```
It must be your production database's host (and, per step 0, without `-pooler`). If it is not what you
expect, **STOP** and fix `DATABASE_URL`.

## 3. Check the migration status

```bash
npx prisma migrate status
```

Read the result:

| You see | Meaning | Do |
|---|---|---|
| "Following migrations have not yet been applied: 20260328095949_init, 20261202090000_phase2_db_prep" | The database was created without migrations (for example with `prisma db push`), so Prisma has no history. | Go to step 4 (baseline). |
| "Following migrations have not yet been applied: 20261202090000_phase2_db_prep" | Normal. The first migration is already recorded. | Skip step 4, go to step 5. |
| "Database schema is up to date!" | Already applied. | Stop. Nothing to do. Tell us. |
| Any error, or "failed migrations" | Something is wrong. | **STOP** and send it to us. |

## 4. Baseline (only if step 3 said the init migration is not applied)

This tells Prisma "the tables from the first migration already exist". It changes only Prisma's own
bookkeeping table, not your data. First prove the live tables really match that first migration:

```bash
git show eb69de2:prisma/schema.prisma > /tmp/old-schema.prisma
npx prisma migrate diff --from-config-datasource --to-schema /tmp/old-schema.prisma --script
```
A good result is exactly `-- This is an empty migration.` If it prints any SQL, **STOP** and send it to us:
the live database differs from what we expect and baselining would be wrong.

If (and only if) it is empty:

```bash
npx prisma migrate resolve --applied 20260328095949_init
npx prisma migrate status
```
Status should now list only `20261202090000_phase2_db_prep` as not yet applied.

## 5. Duplicate transaction-ID pre-check (mandatory)

The new unique index refuses a payment transaction ID that appears twice (ignoring upper/lower case). Check
that none exist. Run this in your provider's SQL console (Neon SQL Editor, or Vercel Storage, your database, Query):

```sql
SELECT upper("transactionId") AS trx, count(*) AS n, array_agg("id") AS payment_ids
FROM "payment_submissions"
WHERE "transactionId" IS NOT NULL
GROUP BY upper("transactionId")
HAVING count(*) > 1;
```

- **0 rows:** good, continue.
- **Any rows:** do **not** continue. Send us the result. We decide with you which submission is the real one.
  Nothing is deleted automatically. (If you skip this check, the migration itself refuses to run and stops
  with a clear message, changing nothing, see "If something goes wrong".)

Also record "before" numbers so you can compare after:

```sql
SELECT (SELECT count(*) FROM "users") AS users,
       (SELECT count(*) FROM "orders") AS orders,
       (SELECT count(*) FROM "payment_submissions") AS payments,
       (SELECT count(*) FROM "products") AS products,
       (SELECT count(*) FROM "categories") AS categories;
```

## 6. Apply the migration

```bash
npx prisma migrate deploy
```
Good result: "The following migration(s) have been applied: ... 20261202090000_phase2_db_prep" and
"All migrations have been successfully applied." Then:

```bash
npx prisma migrate status
```
Good result: "Database schema is up to date!"

The migration runs as one all-or-nothing step: if anything fails, none of it is kept. It waits at most 5
seconds for a table lock. If you see `canceling statement due to lock timeout`, nothing was changed: go to
"If something goes wrong", then try again at a quieter moment after sending us the error.

## 7. Verify (SQL console)

Run each query and compare with "expected".

**a) Indexes exist** (expected: 13 rows, listed below):
```sql
SELECT tablename, indexname FROM pg_indexes
WHERE schemaname = 'public'
  AND (indexname LIKE '%\_idx' OR indexname = 'payment_submissions_transactionId_upper_key')
ORDER BY tablename, indexname;
```
Expected names: `cart_items_userId_idx`, `order_items_orderId_idx`, `orders_orderStatus_idx`,
`orders_userId_createdAt_idx`, `payment_submissions_orderId_idx`, `payment_submissions_status_idx`,
`payment_submissions_userId_idx`, `payment_submissions_transactionId_upper_key`,
`prescriptions_userId_status_idx`, `products_categoryId_isActive_idx`, `products_isActive_isFeatured_idx`,
`users_email_lower_idx`, `wishlist_items_userId_idx`.

**b) New columns exist** (expected: 15 rows: 11 for orders, 3 for products, 1 for categories):
```sql
SELECT table_name, column_name FROM information_schema.columns
WHERE table_schema = 'public'
  AND ((table_name = 'orders' AND column_name IN ('shippingName','shippingPhone','shippingAddressLine','shippingArea','shippingUpazila','shippingDistrict','shippingDivision','shippingPostcode','shippingHouseFlat','shippingLandmark','shippingAlternatePhone'))
    OR (table_name = 'products' AND column_name IN ('unitsPerStrip','stripsPerBox','nameBn'))
    OR (table_name = 'categories' AND column_name = 'nameBn'))
ORDER BY table_name, column_name;
```

**c) Backfill** (expected: `backfilled` equals `total_orders`):
```sql
SELECT count(*) AS total_orders, count("shippingPhone") AS backfilled FROM "orders";
```

**d) Nothing was lost:** rerun the "before numbers" query from step 5. Every number must be identical.

**e) The site still works:** open the live site, log in, open a product page, open "My orders".

## 8. Load the catalog (optional, only after we say the code update is deployed)

The seed lives in the updated code, so run it from a checkout that includes that update (we will tell you
which). First run `npx prisma generate` in that checkout, so the seed uses the updated database client. It adds
the 10 categories and 40 products from the demo catalog by slug. It never deletes, never
overwrites the price, stock or text of an existing product or category, never touches orders, and never
creates demo users. Stock numbers it creates are **placeholders**: set real stock in the admin before selling.

```bash
SEED_CATALOG=true ALLOW_PRODUCTION_SEED=true npm run db:seed
```
Good result: a line like `Catalog: 10/10 categories and 40/40 products created, ...`. Running it again is
safe and should report `0/10` and `0/40` created.

If it says it "needs the Phase 2 migration", step 6 has not been applied to this database. It wrote nothing.

**These are demo products with demo prices and stock.** They are the same items the site shows today, so they
are created as active. Before you take real orders, open the admin and review them: edit prices and stock to
real values, or deactivate the ones you do not sell. If you add real products with other slugs they will sit
alongside these, so deactivate the demo ones you do not want customers to see.

## 9. Rotate the admin password (optional, any time)

**STOP and read first.** `SEED_ADMIN_EMAIL` must be **your own existing admin email, typed exactly**. A typo
must never create a second account. The seed refuses to guess: it will not rotate a password for a user who is
not an admin unless you also set `SEED_ADMIN_PROMOTE=true`, and on a remote database it will not create a new
admin unless you set `SEED_ADMIN_CREATE=true`. Do not set either of those unless we asked you to.

Pre-check in the SQL console (use your real admin email in place of the example). It must return **exactly one
row, with role `admin`** and `isActive` true:

```sql
SELECT id, email, role, "isActive" FROM "users" WHERE lower(email) = lower('admin@your-domain');
```
Zero rows, two or more rows, or a role other than `admin`: **STOP** and send us the result (not the password).

Then run `npx prisma generate` once if you have not already in this checkout, and:

```bash
SEED_ADMIN_EMAIL='admin@your-domain' SEED_ADMIN_PASSWORD='a-new-strong-password-12+chars' \
SEED_ADMIN_ROTATE=true ALLOW_PRODUCTION_SEED=true npm run db:seed
```
Good result: `Admin: password rotated`. The password must be at least 12 characters. Without
`SEED_ADMIN_ROTATE=true` an existing admin is left unchanged. This also runs the other seed steps in their
default (skipped unless you set `SEED_CATALOG=true`) mode. Do not keep the password in your shell history:
prefix the command with a space, or clear it with `history -c`.

## 10. What to tell us afterwards

Send: the output of step 6 and of `migrate status`, the results of 7a to 7d (numbers only, no connection
string), whether you ran steps 8 and 9, and the time of the backup. Do **not** send the connection string.
We will then merge the code that uses the new columns and tell you when to set `DB_SCHEMA_V2=true` in Vercel
(it turns on the order address snapshot; it is off by default so it can be switched off again).

## 11. Just before setting `DB_SCHEMA_V2=true` (optional, safe to repeat)

Orders placed after step 6 but before the new code was deployed have no address snapshot (the old code does not
write one). Tracking still works for them (it falls back to the linked address), but you can fill them in. This
is the same statement the migration used; it only touches orders whose snapshot is still empty and never
overwrites one, so running it twice changes nothing the second time. In the SQL console:

```sql
UPDATE "orders" AS o
SET "shippingName" = a."fullName", "shippingPhone" = a."phone", "shippingAddressLine" = a."addressLine",
    "shippingArea" = a."area", "shippingUpazila" = a."upazila", "shippingDistrict" = a."district",
    "shippingDivision" = a."division", "shippingPostcode" = a."postcode", "shippingHouseFlat" = a."houseFlat",
    "shippingLandmark" = a."landmark", "shippingAlternatePhone" = a."alternatePhone"
FROM "addresses" AS a
WHERE a."id" = o."shippingAddressId" AND o."shippingPhone" IS NULL;

SELECT count(*) AS total_orders, count("shippingPhone") AS with_snapshot FROM "orders";
```
Good result: `with_snapshot` equals `total_orders`. Then set `DB_SCHEMA_V2=true` in Vercel and redeploy.

---

## If something goes wrong

**First: STOP. Do not run the migration again yet.**

### The migration stopped with a duplicate transaction-ID message
Text: `P20 migration stopped: N duplicate transaction id group(s) ...`. This is the safety check working. Nothing
was changed. Prisma now records the migration as "failed" and will refuse to continue (error **P3009** on the
next `migrate deploy`). Send us the pre-check result (step 5). After the duplicates are resolved:

```bash
npx prisma migrate resolve --rolled-back 20261202090000_phase2_db_prep
npx prisma migrate deploy
```
Only run `--rolled-back` after confirming nothing was applied (below).

### Any other failure (error P3018, a timeout, a lost connection)
1. Check whether anything was applied. This should return **0** (all-or-nothing means a failed run keeps
   nothing):
   ```sql
   SELECT count(*) FROM information_schema.columns
   WHERE table_name = 'orders' AND column_name = 'shippingPhone';
   ```
2. If it is 0, mark the failed attempt as rolled back, then send us the error before trying again:
   ```bash
   npx prisma migrate resolve --rolled-back 20261202090000_phase2_db_prep
   ```
3. If it is not 0 (it should not happen), do **not** use `--applied` or `--rolled-back`. Send us the results of
   step 7 and wait for instructions. Last resort is restoring the step 1 backup.

### P3009 "found failed migrations"
A previous attempt failed and Prisma is protecting you. Follow the two sections above; `--rolled-back` is the
fix only once step 1 of "Any other failure" shows 0.

### P3005 "The database schema is not empty"
The database was created without migrations. Do step 4 (baseline), then step 6.

### Undoing a successful migration (rarely needed)
Everything added is optional for the old code, so leaving it in place is safe. Only if we ask you to remove
it, run in the SQL console (this drops the snapshot data collected so far):

```sql
DROP INDEX IF EXISTS "users_email_lower_idx", "orders_userId_createdAt_idx", "orders_orderStatus_idx",
  "order_items_orderId_idx", "prescriptions_userId_status_idx", "payment_submissions_orderId_idx",
  "payment_submissions_userId_idx", "payment_submissions_status_idx", "products_categoryId_isActive_idx",
  "products_isActive_isFeatured_idx", "cart_items_userId_idx", "wishlist_items_userId_idx",
  "payment_submissions_transactionId_upper_key";
-- then the columns, only if asked:
-- ALTER TABLE "orders" DROP COLUMN "shippingName", DROP COLUMN "shippingPhone", ... (the 11 shipping* columns except shippingAddressId);
-- ALTER TABLE "products" DROP COLUMN "unitsPerStrip", DROP COLUMN "stripsPerBox", DROP COLUMN "nameBn";
-- ALTER TABLE "categories" DROP COLUMN "nameBn";
-- DELETE FROM "_prisma_migrations" WHERE migration_name = '20261202090000_phase2_db_prep';
```
Restoring the step 1 backup is the alternative, but it also discards any orders placed since.

## Follow-ups not in this migration

- Money columns stay `Float` (double precision). Moving to integer paisa or `Decimal` is a separate,
  riskier migration (it rewrites data) and needs its own plan.
- Coupon and CouponRedemption tables (per-user limits, expiry, redemption inside the order transaction) are
  not created: the server has no code that would use them, and the rules need an owner decision first.
- A database sequence for order numbers: the current random order numbers are already collision-safe.
- The snapshot copies name, phone, address line, area, upazila, district, division, postcode, house/flat,
  landmark and alternate phone. It does not copy `deliveryNote` (the free-text note stays on the order's `note`).
- An index on `order_status_logs(orderId)` (used by order tracking) was not requested; consider adding it.
- A unique index on `lower(email)` once existing users are confirmed to have no case-duplicates.

## How this was tested (and what was not)

The migration SQL, the guard, the P3009 recovery and the seed were run against a **throwaway in-memory
PostgreSQL (PGlite) on 127.0.0.1**, never against your live database. Results are in the P20 report. PGlite
is not identical to Neon: the real database has not seen this SQL, which is why the backup comes first.
