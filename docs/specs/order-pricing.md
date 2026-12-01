# Order pricing and checkout rules (server)

Implemented by P03. Source of truth in code: `src/lib/pricing.ts` (pure, shared by the client checkout service and `POST /api/orders`), `src/lib/server/order-service.ts` (transactional placement), `src/lib/server/transitions.ts` (status tables).

## Who decides what
The client sends only `productId` and `quantity` (int 1-100, at most 50 lines; duplicate lines are merged and re-checked against 100), plus `shippingAddressId`, `paymentMethod`, and optionally `prescriptionId`, `couponCode`, `note`. Names, prices, discount prices, the Rx flag, delivery charge, discount and total are always read or computed on the server. Extra legacy keys (`price`, `total`, ...) are ignored.

## Money
- Calculations run in integer paisa and are converted back, so every stored figure has at most 2 decimals.
- Unit price = `discountPrice` when it is positive and lower than `price`, otherwise `price`.
- `subtotal` = sum of unit price x quantity (already net of product discounts).

## Semantics (accepted decisions)
- `Order.discount` is the **coupon discount only**. Product savings are not stored in it (they remain derivable from `OrderItem.price` vs `discountPrice`).
- `total = subtotal - discount + deliveryCharge`.
- **Free delivery is judged on the subtotal before the coupon**: `subtotal >= freeDeliveryThreshold` gives a delivery charge of 0. A coupon can never push an order back into paying delivery.
- Delivery charge and threshold come from `StoreSetting` (`deliveryCharge`, `freeDeliveryThreshold`) when present and sane (finite, >= 0), otherwise from `DELIVERY_CHARGE` / `FREE_DELIVERY_THRESHOLD` in `src/lib/constants`.
- Coupons: flat BDT amount with a minimum subtotal, defined once in `COUPONS` (`PHARMA10`, `WELCOME50`, `HEALTH20`). Codes are trimmed and case-insensitive. An unknown code or a subtotal below the minimum gives 400. The discount is capped at the subtotal. There is no redemption tracking yet, so a code can be reused on every order (needs a coupon/redemption table in Phase 2).
- Client mock (P14): `checkoutService.placeOrder`, the cart summary and the checkout preview now all call `computeTotals`, so coupons reduce the total and `discount` is coupon-only. Product savings are shown separately as "You save" and never stored. An invalid coupon makes the mock reject the order with the same message the server returns as 400.
- Delivery by district (P14): `src/lib/delivery.ts` holds the zone table (Dhaka city 60 / same or next day, rest of the Dhaka division 80 / 1-2 days, other divisions 120 / 2-4 days; districts come from the geo data). `computeTotals` takes an optional `district`; with a recognised district the zone fee replaces the flat `deliveryCharge`, otherwise behaviour is unchanged. The free-delivery threshold is unchanged and still configurable. The server (`order-service`) does NOT pass a district yet, so API orders still use the flat charge; wiring the address district into the server is a Phase 2 decision (it changes API prices).

## Prescriptions
- Rx status comes from `Product.isPrescriptionRequired` in the DB, never from the client.
- If any item needs a prescription, `prescriptionId` must belong to the user and be `approved`; otherwise 400.
- **Rx orders always enter `prescription_review_pending`** (the pharmacist still checks the items against the approved prescription). Non-Rx orders enter `pending`.
- An Rx order cannot be advanced by an admin (other than cancel or reject) unless its linked prescription is approved.

## Placement (single `$transaction`)
1. Shipping address must be `{id, userId}` of the buyer, else 400. Products must exist and be active, else 400.
2. Prescription check (above), totals, coupon validation.
3. Atomic stock decrement per product (sorted by id): `updateMany where { id, isActive: true, stockQty: { gte: qty } }`. Count 0 gives 409 "<name> is out of stock" and the whole transaction rolls back.
4. Create the order with an item snapshot from the DB, plus the first status-log entry, then clear the user's cart.
5. Order number is `PN-` plus 13 Crockford base32 characters from 8 random bytes. A unique-index collision (P2002) retries the whole transaction, up to 3 attempts.
- `paymentStatus` starts as `cod_pending` for COD and `pending` otherwise; wallet payments are submitted through `POST /api/payments`.

## Payments
Wallet methods only, and the method must match the order's. The amount must equal the order total (compared in paisa). The transaction id is uppercased and must be unused on any other submission (checked in code under an advisory lock until a unique index exists). Verified orders never regress.

## Status transitions
Admin changes are validated against the tables in `src/lib/server/transitions.ts` and written with the status log in one transaction; the update is guarded on the previously read status (409 if it changed). Cancelling or rejecting an order returns its items to stock.
