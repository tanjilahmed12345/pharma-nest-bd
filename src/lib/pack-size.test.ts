import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STRIPS_PER_BOX,
  cartQuantityFor,
  getPackOptions,
  maxStepsFor,
  parsePackSize,
  perUnitPrice,
} from '@/lib/pack-size';

describe('parsePackSize', () => {
  it('reads "10 tablets/strip" as a strip of 10 tablets', () => {
    expect(parsePackSize('10 tablets/strip')).toEqual({
      unitsPerPack: 10,
      unit: 'tablet',
      isStrip: true,
      stripsPerBox: DEFAULT_STRIPS_PER_BOX,
    });
  });

  it('treats small tablet/capsule packs without the word strip as strips', () => {
    expect(parsePackSize('10 tablets')).toMatchObject({ unit: 'tablet', isStrip: true });
    expect(parsePackSize('14 capsules')).toMatchObject({ unit: 'capsule', unitsPerPack: 14, isStrip: true });
  });

  it('does not treat a 30-tablet pack as a strip unless the text says so', () => {
    expect(parsePackSize('30 tablets')).toMatchObject({ unitsPerPack: 30, isStrip: false });
    expect(parsePackSize('30 tablets/strip')).toMatchObject({ isStrip: true });
  });

  it('is not a strip for liquids, devices and sachets', () => {
    expect(parsePackSize('60ml bottle')).toMatchObject({ unit: 'ml', unitsPerPack: 60, isStrip: false });
    expect(parsePackSize('1 unit + 10 strips')).toMatchObject({ unit: 'unit', isStrip: false });
    expect(parsePackSize('20 sachets')).toMatchObject({ unit: 'sachet', isStrip: false });
    expect(parsePackSize('40 pcs')).toMatchObject({ unit: 'piece', isStrip: false });
  });

  it('reads an explicit strips-per-box from the text', () => {
    expect(parsePackSize('10 tablets/strip, 5 strips/box')?.stripsPerBox).toBe(5);
    expect(parsePackSize('10 tablets/strip, box of 12 strips')?.stripsPerBox).toBe(12);
  });

  it('returns null for text it cannot read', () => {
    expect(parsePackSize('')).toBeNull();
    expect(parsePackSize(undefined)).toBeNull();
    expect(parsePackSize(null)).toBeNull();
    expect(parsePackSize('assorted')).toBeNull();
    expect(parsePackSize('0 tablets')).toBeNull();
    expect(parsePackSize('10 widgets')).toBeNull();
  });
});

describe('getPackOptions', () => {
  it('offers 1 strip and 1 box (N strips) for strip products', () => {
    expect(getPackOptions('10 tablets/strip')).toEqual([
      { id: 'strip', multiplier: 1, units: 10 },
      { id: 'box', multiplier: 10, units: 100 },
    ]);
  });

  it('uses the explicit box size', () => {
    expect(getPackOptions('10 tablets/strip, 5 strips/box')?.[1]).toEqual({ id: 'box', multiplier: 5, units: 50 });
  });

  it('returns null (plain stepper fallback) for non-strip or unreadable packs', () => {
    expect(getPackOptions('60ml bottle')).toBeNull();
    expect(getPackOptions('30 tablets')).toBeNull();
    expect(getPackOptions('nonsense')).toBeNull();
    expect(getPackOptions(undefined)).toBeNull();
  });
});

describe('perUnitPrice', () => {
  it('divides the pack price by the units, rounded to paisa', () => {
    expect(perUnitPrice(25, parsePackSize('10 tablets/strip'))).toBe(2.5);
    expect(perUnitPrice(10, parsePackSize('14 capsules'))).toBe(0.71);
  });

  it('is null for single units, liquids and unparseable packs', () => {
    expect(perUnitPrice(100, parsePackSize('1 unit'))).toBeNull();
    expect(perUnitPrice(100, parsePackSize('60ml bottle'))).toBeNull();
    expect(perUnitPrice(100, null)).toBeNull();
  });
});

describe('cart quantity and stock', () => {
  const [strip, box] = getPackOptions('10 tablets/strip')!;

  it('maps selected steps to cart quantity in strips', () => {
    expect(cartQuantityFor(strip, 3)).toBe(3);
    expect(cartQuantityFor(box, 1)).toBe(10);
    expect(cartQuantityFor(box, 2)).toBe(20);
  });

  it('limits steps by stock', () => {
    expect(maxStepsFor(strip, 25)).toBe(25);
    expect(maxStepsFor(box, 25)).toBe(2);
    expect(maxStepsFor(box, 9)).toBe(0);
  });
});
