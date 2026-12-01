import { describe, expect, it } from 'vitest';
import {
  addressSchema,
  categorySchema,
  forgotPasswordSchema,
  loginSchema,
  prescriptionUploadSchema,
  productSchema,
  registerSchema,
  walletPaymentSchema,
} from '@/lib/validators';

function messages(result: { success: boolean; error?: { issues: { message: string; path: PropertyKey[] }[] } }) {
  return (result.error?.issues ?? []).map((i) => `${i.path.join('.')}: ${i.message}`);
}

describe('Bangladesh phone validation (via walletPaymentSchema.senderNumber)', () => {
  const parse = (senderNumber: string) => walletPaymentSchema.safeParse({ senderNumber, transactionId: 'TRX1234' });

  it.each(['01712345678', '01312345678', '01912345678', '8801712345678', '+8801712345678'])('accepts %s', (n) => {
    expect(parse(n).success).toBe(true);
  });

  it.each([
    ['too short', '0171234567'],
    ['too long', '017123456789'],
    ['operator digit 0-2 after 01', '01212345678'],
    ['no leading 0 or country code', '1712345678'],
    ['letters', '0171234567a'],
    ['spaces', '01712 345678'],
    ['wrong country code', '+9101712345678'],
    ['empty', ''],
  ])('rejects %s (%s)', (_label, n) => {
    const result = parse(n);
    expect(result.success).toBe(false);
    expect(messages(result)).toContain('senderNumber: Enter a valid Bangladesh phone number');
  });
});

describe('loginSchema', () => {
  it('accepts an email and any non-empty password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
  });

  it('rejects a bad email and an empty password with field messages', () => {
    const result = loginSchema.safeParse({ email: 'nope', password: '' });
    expect(messages(result)).toEqual(['email: Enter a valid email', 'password: Password is required']);
  });
});

describe('registerSchema', () => {
  const valid = {
    name: 'Rahim Uddin',
    email: 'rahim@example.com',
    phone: '01712345678',
    password: 'Str0ng!pass',
    confirmPassword: 'Str0ng!pass',
  };

  it('accepts a valid registration', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['too short', 'Aa1!', 'Password must be at least 8 characters'],
    ['no uppercase', 'str0ng!pass', 'Password must contain at least one uppercase letter'],
    ['no digit', 'Strong!pass', 'Password must contain at least one number'],
    ['no special character', 'Str0ngpass1', 'Password must contain at least one special character'],
  ])('rejects a password that is %s', (_label, password, message) => {
    const result = registerSchema.safeParse({ ...valid, password, confirmPassword: password });
    expect(messages(result)).toContain(`password: ${message}`);
  });

  it('reports a confirm-password mismatch on confirmPassword', () => {
    const result = registerSchema.safeParse({ ...valid, confirmPassword: 'Different1!' });
    expect(messages(result)).toEqual(['confirmPassword: Passwords do not match']);
  });

  it('rejects a one-character name and a bad phone', () => {
    const result = registerSchema.safeParse({ ...valid, name: 'R', phone: '123' });
    expect(messages(result)).toEqual([
      'name: Name must be at least 2 characters',
      'phone: Enter a valid Bangladesh phone number',
    ]);
  });
});

describe('forgotPasswordSchema', () => {
  it('requires a valid email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'a@b.co' }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: 'a@' }).success).toBe(false);
  });
});

describe('addressSchema', () => {
  const valid = {
    fullName: 'Rahim Uddin',
    phone: '01712345678',
    division: 'Dhaka',
    district: 'Dhaka',
    upazila: 'Dhanmondi',
    postcode: '1205',
    area: 'Dhanmondi',
    addressLine: 'Road 8',
    houseFlat: '12/A',
  };

  it('accepts a valid address with the optional fields omitted', () => {
    expect(addressSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts the optional fields when provided', () => {
    const result = addressSchema.safeParse({ ...valid, alternatePhone: '', landmark: 'Near park', deliveryNote: 'Call first' });
    expect(result.success).toBe(true);
  });

  it('flags every missing required field', () => {
    const result = addressSchema.safeParse({});
    const paths = (result.error?.issues ?? []).map((i) => i.path.join('.')).sort();
    expect(paths).toEqual(
      ['addressLine', 'area', 'district', 'division', 'fullName', 'houseFlat', 'phone', 'postcode', 'upazila'].sort()
    );
  });

  it('requires a postcode of at least 4 characters', () => {
    expect(messages(addressSchema.safeParse({ ...valid, postcode: '120' }))).toEqual(['postcode: Postcode is required']);
  });

  it('does not validate the alternate phone format (pinned)', () => {
    expect(addressSchema.safeParse({ ...valid, alternatePhone: 'not a phone' }).success).toBe(true);
  });
});

describe('prescriptionUploadSchema', () => {
  it('accepts a valid upload and treats notes as optional', () => {
    const result = prescriptionUploadSchema.safeParse({ patientName: 'Rahim', doctorName: 'Dr. Karim', issueDate: '2026-11-01' });
    expect(result.success).toBe(true);
  });

  it('rejects short names and a missing date', () => {
    const result = prescriptionUploadSchema.safeParse({ patientName: 'R', doctorName: 'D', issueDate: '' });
    expect(messages(result)).toEqual([
      'patientName: Patient name is required',
      'doctorName: Doctor name is required',
      'issueDate: Issue date is required',
    ]);
  });
});

describe('walletPaymentSchema', () => {
  it('requires a transaction id of at least 4 characters', () => {
    const short = walletPaymentSchema.safeParse({ senderNumber: '01712345678', transactionId: 'abc' });
    expect(messages(short)).toEqual(['transactionId: Transaction ID is required']);
    expect(walletPaymentSchema.safeParse({ senderNumber: '01712345678', transactionId: 'abcd' }).success).toBe(true);
  });
});

describe('productSchema', () => {
  const valid = {
    name: 'Napa',
    genericName: 'Paracetamol',
    brand: 'Napa',
    manufacturer: 'Beximco',
    categoryId: 'cat-1',
    dosageForm: 'tablet',
    strength: '500mg',
    packSize: '10 tablets',
    price: 10,
    shortDescription: 'Pain relief',
    stockQty: 5,
    isPrescriptionRequired: false,
    isFeatured: false,
    isActive: true,
  };

  it('accepts a minimal valid product', () => {
    expect(productSchema.safeParse(valid).success).toBe(true);
  });

  it('coerces numeric strings from form inputs', () => {
    const result = productSchema.safeParse({ ...valid, price: '12.5', stockQty: '7', discountPrice: '9' });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ price: 12.5, stockQty: 7, discountPrice: 9 });
  });

  it.each([0, -1])('rejects a non-positive price (%s)', (price) => {
    expect(messages(productSchema.safeParse({ ...valid, price }))).toEqual(['price: Price must be positive']);
  });

  it('rejects negative and fractional stock', () => {
    expect(messages(productSchema.safeParse({ ...valid, stockQty: -1 }))).toEqual(['stockQty: Stock cannot be negative']);
    expect(productSchema.safeParse({ ...valid, stockQty: 1.5 }).success).toBe(false);
  });

  it('does not check that discountPrice is below price (pinned)', () => {
    expect(productSchema.safeParse({ ...valid, price: 10, discountPrice: 50 }).success).toBe(true);
  });

  it('requires the boolean flags to be real booleans', () => {
    expect(productSchema.safeParse({ ...valid, isActive: 'true' }).success).toBe(false);
  });
});

describe('categorySchema', () => {
  it('accepts a valid category and coerces sortOrder', () => {
    const result = categorySchema.safeParse({ name: 'OTC', isActive: true, sortOrder: '3' });
    expect(result.success).toBe(true);
    expect(result.data?.sortOrder).toBe(3);
  });

  it('rejects a one-character name and a negative sort order', () => {
    const result = categorySchema.safeParse({ name: 'O', isActive: true, sortOrder: -1 });
    expect(result.success).toBe(false);
    expect(messages(result)[0]).toBe('name: Category name is required');
  });
});
