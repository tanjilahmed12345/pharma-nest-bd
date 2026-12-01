-- Phase 2 database preparation (P20). ADDITIVE ONLY: no table or column is dropped,
-- renamed or retyped, and no existing row is deleted. Money columns stay DOUBLE PRECISION.
--
-- Safe to apply to a database that already holds users and orders, and the currently
-- deployed app (which does not know about the new columns) keeps working before and after.
--
-- Prisma runs this whole file as ONE multi-statement command, which Postgres executes as a
-- single implicit transaction: if any statement fails (for example the duplicate guard in
-- section 1), everything in this file is rolled back and the database is left untouched.
-- For that reason there is no CREATE INDEX CONCURRENTLY here (it cannot run in a
-- transaction). The tables are small, so the brief lock while an index builds is fine.
--
-- Every statement is idempotent (IF NOT EXISTS), so applying the file by hand with psql after
-- a partial run is also safe. Runbook: docs/db-runbook.md.

-- Give up (and roll everything back) instead of queueing behind a long-running query on one of
-- these tables. SET LOCAL lasts only for this migration's transaction. If it triggers, nothing
-- was changed: follow "If something goes wrong" in docs/db-runbook.md and retry when quieter.
SET LOCAL lock_timeout = '5s';

-- ============================================================
-- 1. Guard: refuse to create the unique transactionId index over duplicate data.
--    Runs FIRST and changes nothing; it only raises an error with instructions.
--    Pre-check query (also in the runbook):
--      SELECT upper("transactionId") AS trx, count(*) AS n, array_agg("id") AS payment_ids
--      FROM "payment_submissions" WHERE "transactionId" IS NOT NULL
--      GROUP BY upper("transactionId") HAVING count(*) > 1;
-- ============================================================
DO $$
DECLARE
  dup_groups integer;
BEGIN
  SELECT count(*) INTO dup_groups
  FROM (
    SELECT upper("transactionId")
    FROM "payment_submissions"
    WHERE "transactionId" IS NOT NULL
    GROUP BY upper("transactionId")
    HAVING count(*) > 1
  ) AS d;

  IF dup_groups > 0 THEN
    RAISE EXCEPTION 'P20 migration stopped: % duplicate transaction id group(s) (case-insensitive) exist in payment_submissions. No data was changed or deleted. Run the duplicate pre-check query from docs/db-runbook.md, resolve the rows by hand with the pharmacy, then re-run.', dup_groups
      USING HINT = 'Find them with: SELECT upper("transactionId"), count(*) FROM "payment_submissions" WHERE "transactionId" IS NOT NULL GROUP BY 1 HAVING count(*) > 1;';
  END IF;
END
$$;

-- ============================================================
-- 2. New nullable columns (metadata-only change in Postgres, no table rewrite)
-- ============================================================

-- Product pack structure and Bangla names (nullable: existing rows stay NULL).
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "unitsPerStrip" INTEGER;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "stripsPerBox" INTEGER;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "nameBn" TEXT;
ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "nameBn" TEXT;

-- Order shipping address snapshot, so editing or deleting an address cannot rewrite history.
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingName" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingPhone" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingAddressLine" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingArea" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingUpazila" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingDistrict" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingDivision" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingPostcode" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingHouseFlat" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingLandmark" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shippingAlternatePhone" TEXT;

-- ============================================================
-- 3. Backfill the snapshot from the linked address (existing orders only; it never
--    overwrites a snapshot that is already set, so re-running is harmless).
--    shippingAddressId is NOT NULL with a RESTRICT foreign key, so every order has an address.
-- ============================================================
UPDATE "orders" AS o
SET "shippingName"        = a."fullName",
    "shippingPhone"       = a."phone",
    "shippingAddressLine" = a."addressLine",
    "shippingArea"        = a."area",
    "shippingUpazila"     = a."upazila",
    "shippingDistrict"    = a."district",
    "shippingDivision"    = a."division",
    "shippingPostcode"    = a."postcode",
    "shippingHouseFlat"   = a."houseFlat",
    "shippingLandmark"    = a."landmark",
    "shippingAlternatePhone" = a."alternatePhone"
FROM "addresses" AS a
WHERE a."id" = o."shippingAddressId"
  AND o."shippingPhone" IS NULL;

-- ============================================================
-- 4. Secondary indexes (names follow Prisma's {table}_{columns}_idx convention)
-- ============================================================

-- Functional index. Prisma cannot express it in schema.prisma, so it only exists here.
-- Serves findUserByEmail: WHERE lower("email") = lower($1) (src/lib/auth.ts).
CREATE INDEX IF NOT EXISTS "users_email_lower_idx" ON "users" (lower("email"));

CREATE INDEX IF NOT EXISTS "orders_userId_createdAt_idx" ON "orders" ("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "orders_orderStatus_idx" ON "orders" ("orderStatus");
CREATE INDEX IF NOT EXISTS "order_items_orderId_idx" ON "order_items" ("orderId");
CREATE INDEX IF NOT EXISTS "prescriptions_userId_status_idx" ON "prescriptions" ("userId", "status");
CREATE INDEX IF NOT EXISTS "payment_submissions_orderId_idx" ON "payment_submissions" ("orderId");
CREATE INDEX IF NOT EXISTS "payment_submissions_userId_idx" ON "payment_submissions" ("userId");
CREATE INDEX IF NOT EXISTS "payment_submissions_status_idx" ON "payment_submissions" ("status");
CREATE INDEX IF NOT EXISTS "products_categoryId_isActive_idx" ON "products" ("categoryId", "isActive");
CREATE INDEX IF NOT EXISTS "products_isActive_isFeatured_idx" ON "products" ("isActive", "isFeatured");
CREATE INDEX IF NOT EXISTS "cart_items_userId_idx" ON "cart_items" ("userId");
CREATE INDEX IF NOT EXISTS "wishlist_items_userId_idx" ON "wishlist_items" ("userId");

-- ============================================================
-- 5. Partial unique index: a mobile-wallet transaction id can be used only once,
--    compared case-insensitively. Turns the advisory-lock check in
--    src/app/api/payments/route.ts into a database guarantee. Section 1 has already
--    verified there are no duplicates, so this cannot fail on existing data.
--    Prisma cannot express partial/functional indexes; schema.prisma only has a comment.
-- ============================================================
CREATE UNIQUE INDEX IF NOT EXISTS "payment_submissions_transactionId_upper_key"
  ON "payment_submissions" (upper("transactionId"))
  WHERE "transactionId" IS NOT NULL;
