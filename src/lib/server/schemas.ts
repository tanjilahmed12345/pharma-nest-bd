/**
 * Server-side request schemas. Every write route validates its body against an
 * allow-list from here and passes only the parsed result to Prisma, never the
 * raw body. userId, status, verifiedBy and similar fields are never accepted
 * from clients.
 *
 * Mutation bodies use z.strictObject: unknown keys are rejected (400) rather
 * than silently dropped, so a mass-assignment attempt is visible.
 */
import { z } from 'zod';
import { roundMoney } from '@/lib/pricing';
import { isValidBdMobile, normalizeBdPhone } from '@/lib/server/phone';

// ---------- primitives ----------

export const idSchema = z.string().trim().min(1).max(64);

const text = (max: number, min = 1) => z.string().trim().min(min).max(max);
const optionalText = (max: number) => z.string().trim().max(max);

export const bdPhoneSchema = z
  .string()
  .trim()
  .max(20)
  .refine(isValidBdMobile, 'Enter a valid Bangladesh mobile number')
  .transform(normalizeBdPhone);

/** '' and null both clear the value. undefined means "not provided". */
const optionalPhone = z
  .union([z.literal(''), bdPhoneSchema])
  .nullish()
  .transform((v) => (v === undefined ? undefined : v || null));

const money = (max = 10_000_000) =>
  z.number().finite().positive().max(max).transform(roundMoney);

/** https URL, or a site-relative path. Rejects javascript:, data:, http:, protocol-relative. */
export const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (value.startsWith('/') && !value.startsWith('//')) return !value.includes('\\');
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password;
    } catch {
      return false;
    }
  }, 'Must be an https URL or a site-relative path');

const httpsOnlyUrlSchema = safeUrlSchema.refine((v) => v.startsWith('https://'), 'Must be an https URL');

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lowercase letters, numbers and hyphens only');

/** Reject {} bodies on partial updates. */
function nonEmpty<T extends Record<string, unknown>>(value: T): boolean {
  return Object.values(value).some((v) => v !== undefined);
}
const NON_EMPTY_MESSAGE = 'Provide at least one field to update';

// ---------- enums ----------

export const paymentMethodSchema = z.enum(['bkash', 'nagad', 'rocket', 'cod']);
export const walletMethodSchema = z.enum(['bkash', 'nagad', 'rocket']);
export const orderStatusSchema = z.enum([
  'pending',
  'prescription_review_pending',
  'approved',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'rejected',
]);
export const paymentStatusSchema = z.enum(['pending', 'cod_pending', 'submitted', 'verified', 'rejected']);
export const prescriptionStatusSchema = z.enum(['pending', 'approved', 'rejected', 'needs_clarification']);

// ---------- orders ----------

export const MAX_ITEM_QUANTITY = 100;
export const MAX_ORDER_LINES = 50;

const quantitySchema = z.number().int().min(1).max(MAX_ITEM_QUANTITY);

/**
 * Customer order. Deliberately non-strict: legacy clients also send names,
 * prices and totals, which are ignored (everything is recomputed from the DB).
 */
export const createOrderSchema = z.object({
  items: z
    .array(z.object({ productId: idSchema, quantity: quantitySchema }))
    .min(1)
    .max(MAX_ORDER_LINES),
  shippingAddressId: idSchema,
  paymentMethod: paymentMethodSchema,
  prescriptionId: idSchema.nullish(),
  couponCode: z.string().trim().max(32).nullish(),
  note: optionalText(500).nullish(),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

// ---------- addresses ----------

const addressFields = {
  fullName: text(100, 2),
  phone: bdPhoneSchema,
  alternatePhone: optionalPhone,
  division: text(100),
  district: text(100),
  upazila: text(100),
  postcode: z.string().trim().regex(/^[0-9A-Za-z-]{4,10}$/, 'Enter a valid postcode'),
  area: text(100),
  addressLine: text(300),
  houseFlat: text(100),
  landmark: optionalText(200).nullish(),
  deliveryNote: optionalText(300).nullish(),
  isDefault: z.boolean().optional(),
};

export const addressCreateSchema = z.strictObject(addressFields);
export const addressUpdateSchema = z
  .strictObject(addressFields)
  .partial()
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

// ---------- cart & wishlist ----------

export const cartAddSchema = z.strictObject({
  productId: idSchema,
  quantity: quantitySchema.default(1),
});
export const cartUpdateSchema = z.strictObject({ quantity: quantitySchema });
export const wishlistToggleSchema = z.strictObject({ productId: idSchema });

// ---------- payments ----------

export const transactionIdSchema = z
  .string()
  .trim()
  .min(4)
  .max(40)
  .regex(/^[A-Za-z0-9_-]+$/, 'Transaction ID may contain letters, numbers, - and _')
  .transform((v) => v.toUpperCase());

export const paymentSubmitSchema = z.strictObject({
  orderId: idSchema,
  method: walletMethodSchema,
  senderNumber: bdPhoneSchema,
  transactionId: transactionIdSchema,
  amount: z.number().finite().positive().max(10_000_000),
  screenshotUrl: httpsOnlyUrlSchema.nullish(),
});

export const adminPaymentUpdateSchema = z.strictObject({
  status: z.enum(['verified', 'rejected']),
  note: optionalText(500).nullish(),
});

// ---------- prescriptions ----------

const issueDateSchema = z
  .string()
  .trim()
  .max(40)
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date')
  .refine((v) => Date.parse(v) <= Date.now() + 24 * 3600 * 1000, 'Issue date cannot be in the future');

export const prescriptionCreateSchema = z.strictObject({
  imageUrl: httpsOnlyUrlSchema,
  fileName: text(200).optional(),
  patientName: text(100, 2),
  doctorName: text(100, 2),
  issueDate: issueDateSchema.optional(),
  notes: optionalText(1000).nullish(),
});

export const adminPrescriptionUpdateSchema = z.strictObject({
  status: prescriptionStatusSchema,
  pharmacistNote: optionalText(1000).nullish(),
});

// ---------- admin: orders, customers ----------

export const adminOrderUpdateSchema = z
  .strictObject({
    orderStatus: orderStatusSchema.optional(),
    paymentStatus: paymentStatusSchema.optional(),
    note: optionalText(500).nullish(),
  })
  .refine((v) => v.orderStatus !== undefined || v.paymentStatus !== undefined, {
    message: 'Provide orderStatus or paymentStatus',
  });

export const adminCustomerUpdateSchema = z.strictObject({ isActive: z.boolean() });

// ---------- admin: catalog ----------

const productFields = {
  name: text(200, 2),
  slug: slugSchema.optional(),
  genericName: optionalText(200),
  brand: optionalText(100),
  manufacturer: optionalText(150),
  categoryId: idSchema,
  dosageForm: text(50),
  strength: optionalText(100),
  packSize: optionalText(100),
  price: money(1_000_000),
  discountPrice: money(1_000_000).nullish(),
  image: safeUrlSchema.or(z.literal('')),
  gallery: z.array(safeUrlSchema).max(10),
  shortDescription: optionalText(500),
  description: optionalText(10_000),
  indications: optionalText(5_000),
  dosageInstructions: optionalText(5_000),
  sideEffects: optionalText(5_000),
  warnings: optionalText(5_000),
  storageInfo: optionalText(2_000),
  stockQty: z.number().int().min(0).max(1_000_000),
  isPrescriptionRequired: z.boolean(),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
  tags: z.array(text(50)).max(30),
};

/** Fields with a DB default are optional on create. */
export const productCreateSchema = z
  .strictObject({
    ...productFields,
    genericName: productFields.genericName.optional(),
    brand: productFields.brand.optional(),
    manufacturer: productFields.manufacturer.optional(),
    strength: productFields.strength.optional(),
    packSize: productFields.packSize.optional(),
    dosageForm: productFields.dosageForm.optional(),
    image: productFields.image.optional(),
    gallery: productFields.gallery.optional(),
    shortDescription: productFields.shortDescription.optional(),
    description: productFields.description.optional(),
    indications: productFields.indications.optional(),
    dosageInstructions: productFields.dosageInstructions.optional(),
    sideEffects: productFields.sideEffects.optional(),
    warnings: productFields.warnings.optional(),
    storageInfo: productFields.storageInfo.optional(),
    stockQty: productFields.stockQty.optional(),
    isPrescriptionRequired: productFields.isPrescriptionRequired.optional(),
    isFeatured: productFields.isFeatured.optional(),
    isActive: productFields.isActive.optional(),
    tags: productFields.tags.optional(),
  })
  .refine((v) => v.discountPrice == null || v.discountPrice < v.price, {
    message: 'discountPrice must be lower than price',
    path: ['discountPrice'],
  });

export const productUpdateSchema = z
  .strictObject(productFields)
  .partial()
  .refine(nonEmpty, NON_EMPTY_MESSAGE)
  .refine((v) => v.price === undefined || v.discountPrice == null || v.discountPrice < v.price, {
    message: 'discountPrice must be lower than price',
    path: ['discountPrice'],
  });

const categoryFields = {
  name: text(100, 2),
  slug: slugSchema.optional(),
  description: optionalText(1_000),
  image: safeUrlSchema.or(z.literal('')),
  parentId: idSchema.nullable(),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(100_000),
};

export const categoryCreateSchema = z.strictObject({
  ...categoryFields,
  description: categoryFields.description.optional(),
  image: categoryFields.image.optional(),
  parentId: categoryFields.parentId.optional(),
  isActive: categoryFields.isActive.optional(),
  sortOrder: categoryFields.sortOrder.optional(),
});

export const categoryUpdateSchema = z
  .strictObject(categoryFields)
  .partial()
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

const merchantNumber = z.union([z.literal(''), z.string().trim().regex(/^\+?[0-9]{10,15}$/, 'Enter a valid number')]);

const settingsFields = {
  storeName: text(100),
  storeEmail: z.union([z.literal(''), z.string().trim().max(150).pipe(z.email())]),
  storePhone: optionalText(30),
  storeAddress: optionalText(300),
  deliveryCharge: z.number().finite().min(0).max(100_000).transform(roundMoney),
  freeDeliveryThreshold: z.number().finite().min(0).max(10_000_000).transform(roundMoney),
  bkashMerchant: merchantNumber,
  nagadMerchant: merchantNumber,
  rocketMerchant: merchantNumber,
  currency: z.string().trim().regex(/^[A-Z]{3}$/),
  currencySymbol: text(5),
};

export const settingsUpdateSchema = z
  .strictObject(settingsFields)
  .partial()
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

// ---------- admin list filters ----------

export const listStatusQuery = {
  order: orderStatusSchema,
  payment: paymentStatusSchema,
  prescription: prescriptionStatusSchema,
};
