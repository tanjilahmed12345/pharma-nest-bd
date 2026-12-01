/**
 * Pack-size parsing and strip/box options for the PDP. Pure, no I/O.
 *
 * `Product` has no structured pack fields, only the free-text `packSize`
 * ("10 tablets/strip", "14 capsules", "60ml bottle", "1 unit + 10 strips").
 * The cart stores quantity in SELLABLE PACKS (one product = one pack, priced at
 * `price`). For tablets/capsules that sellable pack is a strip, so:
 *   - "1 strip" adds quantity 1,
 *   - "1 box"   adds quantity `stripsPerBox` (a box is N strips).
 * Nothing else changes in the cart: still one line per product with an integer quantity.
 */

export type PackUnit = 'tablet' | 'capsule' | 'sachet' | 'piece' | 'ml' | 'unit';

export interface PackInfo {
  /** Units in one sellable pack, e.g. 10 for "10 tablets/strip". */
  unitsPerPack: number;
  unit: PackUnit;
  /** True when one pack is a blister strip (tablets/capsules in a small pack). */
  isStrip: boolean;
  /** Strips in a box: explicit in the text ("box of 10 strips"), otherwise DEFAULT_STRIPS_PER_BOX. */
  stripsPerBox: number;
}

/** Common retail box in Bangladesh; used when the text does not say. Assumption, not catalogue data. */
export const DEFAULT_STRIPS_PER_BOX = 10;

/** Above this many tablets/capsules a pack is a bottle/jar, not a strip, unless the text says "strip". */
const MAX_STRIP_UNITS = 20;

const UNIT_PATTERNS: [RegExp, PackUnit][] = [
  [/^tab(let)?s?$/, 'tablet'],
  [/^cap(sule)?s?$/, 'capsule'],
  [/^sachets?$/, 'sachet'],
  [/^(pcs?|pieces?)$/, 'piece'],
  [/^ml$/, 'ml'],
  [/^units?$/, 'unit'],
];

function toUnit(word: string): PackUnit | null {
  const w = word.toLowerCase();
  for (const [re, unit] of UNIT_PATTERNS) if (re.test(w)) return unit;
  return null;
}

/** Strips per box ONLY when the text states it ("10 strips/box", "box of 12 strips"); null otherwise (no default). */
export function parseExplicitStripsPerBox(text: string | null | undefined): number | null {
  if (typeof text !== 'string') return null;
  const boxMatch =
    text.match(/(\d+)\s*strips?\s*(?:\/|per|in(?:\s+a)?)\s*box/i) ?? text.match(/box\s*(?:of|:)?\s*(\d+)\s*strips?/i);
  const explicit = boxMatch ? Number(boxMatch[1]) : NaN;
  return Number.isInteger(explicit) && explicit >= 2 ? explicit : null;
}

/** Parse the free-text pack size. Returns null when no leading count and unit can be read. */
export function parsePackSize(text: string | null | undefined): PackInfo | null {
  if (typeof text !== 'string') return null;
  const match = text.match(/(\d+(?:\.\d+)?)\s*([a-zA-Z]+)/);
  if (!match) return null;
  const count = Number(match[1]);
  const unit = toUnit(match[2]);
  if (!unit || !Number.isFinite(count) || count <= 0) return null;

  const solid = unit === 'tablet' || unit === 'capsule';
  const mentionsStrip = /\bstrips?\b/i.test(text);
  const bottleLike = /\b(bottle|jar|vial|tube|box|pack|dropper)\b/i.test(text) && !mentionsStrip;
  // A device kit such as "1 unit + 10 strips" is not a medicine strip.
  const isStrip = solid && Number.isInteger(count) && !bottleLike && (mentionsStrip || count <= MAX_STRIP_UNITS);

  const stripsPerBox = parseExplicitStripsPerBox(text) ?? DEFAULT_STRIPS_PER_BOX;

  return { unitsPerPack: count, unit, isStrip, stripsPerBox };
}

export type PackOptionId = 'strip' | 'box';

export interface PackOption {
  id: PackOptionId;
  /** Cart quantity (sellable packs) added per selected step. */
  multiplier: number;
  /** Tablets/capsules etc. per step. */
  units: number;
}

/**
 * Strip/box options, or null when the product has no strip (liquids, devices,
 * big bottles, unparseable text). The caller then falls back to the plain stepper.
 */
export function getPackOptions(packSize: string | null | undefined): PackOption[] | null {
  const info = parsePackSize(packSize);
  if (!info || !info.isStrip) return null;
  return [
    { id: 'strip', multiplier: 1, units: info.unitsPerPack },
    { id: 'box', multiplier: info.stripsPerBox, units: info.unitsPerPack * info.stripsPerBox },
  ];
}

const COUNTABLE: PackUnit[] = ['tablet', 'capsule', 'sachet', 'piece'];

/** Price of one tablet/capsule/sachet/piece, rounded to paisa. Null when the pack is not countable or has a single unit. */
export function perUnitPrice(effectivePackPrice: number, info: PackInfo | null): number | null {
  if (!info || !COUNTABLE.includes(info.unit) || info.unitsPerPack <= 1) return null;
  return Math.round((effectivePackPrice / info.unitsPerPack) * 100) / 100;
}

/** Cart quantity for `steps` of the chosen option, e.g. 2 boxes of 10 strips gives 20. */
export function cartQuantityFor(option: PackOption, steps: number): number {
  return option.multiplier * steps;
}

/** Largest number of steps of this option that the stock allows. */
export function maxStepsFor(option: PackOption, stockQty: number): number {
  return Math.max(0, Math.floor(stockQty / option.multiplier));
}
