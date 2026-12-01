/**
 * Pure helpers for the procedural pack illustrations (no React, no DOM).
 * Everything here is deterministic so it can be unit tested and so that the
 * same product always renders the same picture on server and client.
 */

export type PackView = 'front' | 'open' | 'side';

/**
 * How much text the illustration is allowed to draw.
 * - minimal:  no text at all (thumbnails); labels become neutral placeholder bars
 * - standard: wordmark, strength and the Rx tag (product cards)
 * - full:     adds dosage form and manufacturer lines (gallery, large previews)
 */
export type PackDetail = 'minimal' | 'standard' | 'full';

export type PackShape =
  | 'tablet'
  | 'capsule'
  | 'bottle'
  | 'dropper'
  | 'injection'
  | 'tube'
  | 'inhaler'
  | 'sachet'
  | 'spray'
  | 'device'
  | 'generic';

// --- Shape selection ---------------------------------------------------------

/** Maps a dosage form value (see `DosageForm` in src/types/common.ts) to a drawn shape. */
export function getPackShape(dosageForm: string | undefined | null): PackShape {
  switch ((dosageForm ?? '').trim().toLowerCase()) {
    case 'tablet':
      return 'tablet';
    case 'capsule':
      return 'capsule';
    case 'syrup':
    case 'suspension':
    case 'solution':
      return 'bottle';
    case 'drops':
      return 'dropper';
    case 'injection':
      return 'injection';
    case 'cream':
    case 'ointment':
    case 'gel':
      return 'tube';
    case 'inhaler':
      return 'inhaler';
    case 'powder':
      return 'sachet';
    case 'spray':
      return 'spray';
    case 'device':
      return 'device';
    default:
      return 'generic';
  }
}

// --- Palettes ----------------------------------------------------------------

export interface PackPalette {
  name: PackPaletteName;
  /** Darkest tone: band shading, text accents */
  deep: string;
  /** Main brand-neutral colour of the band / caps */
  base: string;
  /** Light tint used for liquids, glow and highlights */
  light: string;
  /** Very light tint */
  tint: string;
}

export type PackPaletteName =
  | 'teal'
  | 'blue'
  | 'green'
  | 'purple'
  | 'orange'
  | 'red'
  | 'amber'
  | 'slate'
  | 'indigo'
  | 'pink';

export const PACK_PALETTES: readonly PackPalette[] = [
  { name: 'teal', deep: '#0f766e', base: '#14b8a6', light: '#99f6e4', tint: '#f0fdfa' },
  { name: 'blue', deep: '#1d4ed8', base: '#3b82f6', light: '#bfdbfe', tint: '#eff6ff' },
  { name: 'green', deep: '#15803d', base: '#22c55e', light: '#bbf7d0', tint: '#f0fdf4' },
  { name: 'purple', deep: '#6d28d9', base: '#8b5cf6', light: '#ddd6fe', tint: '#f5f3ff' },
  { name: 'orange', deep: '#c2410c', base: '#f97316', light: '#fed7aa', tint: '#fff7ed' },
  { name: 'red', deep: '#b91c1c', base: '#ef4444', light: '#fecaca', tint: '#fef2f2' },
  { name: 'amber', deep: '#b45309', base: '#f59e0b', light: '#fde68a', tint: '#fffbeb' },
  { name: 'slate', deep: '#334155', base: '#64748b', light: '#cbd5e1', tint: '#f8fafc' },
  { name: 'indigo', deep: '#4338ca', base: '#6366f1', light: '#c7d2fe', tint: '#eef2ff' },
  { name: 'pink', deep: '#be185d', base: '#ec4899', light: '#fbcfe8', tint: '#fdf2f8' },
];

/** FNV-1a, 32 bit. Stable across platforms and runtimes. */
export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function normalizeKey(value: string | undefined | null): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Palette keyed by a stable hash of the generic name (case and spacing
 * insensitive), so "Napa" and "Napa Extra" (both paracetamol) match while
 * different generics usually differ. `override` forces a palette by name.
 */
export function getPackPalette(
  genericName: string | undefined | null,
  override?: PackPaletteName,
): PackPalette {
  if (override) {
    const forced = PACK_PALETTES.find((p) => p.name === override);
    if (forced) return forced;
  }
  return PACK_PALETTES[hashString(normalizeKey(genericName)) % PACK_PALETTES.length];
}

// --- Text helpers ------------------------------------------------------------

/** Average glyph width of a bold neutral sans, in em. Deliberately a little generous. */
export const CHAR_WIDTH_EM = 0.58;

export interface FittedText {
  lines: string[];
  fontSize: number;
}

function truncate(line: string, maxChars: number): string {
  if (line.length <= maxChars) return line;
  return `${line.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

/** All ways to break `text` into `lineCount` lines at word boundaries, balanced by length. */
function splitLines(text: string, lineCount: 2 | 3): string[] | null {
  const words = text.split(' ');
  if (words.length < lineCount) return null;
  let best: string[] | null = null;
  let bestLongest = Infinity;
  const consider = (lines: string[]) => {
    const longest = Math.max(...lines.map((l) => l.length));
    if (longest < bestLongest) {
      bestLongest = longest;
      best = lines;
    }
  };
  for (let i = 1; i < words.length; i++) {
    if (lineCount === 2) {
      consider([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
    } else {
      for (let j = i + 1; j < words.length; j++) {
        consider([words.slice(0, i).join(' '), words.slice(i, j).join(' '), words.slice(j).join(' ')]);
      }
    }
  }
  return best;
}

const LINE_HEIGHT_EM = 1.12;

/**
 * Fits text into `maxWidth` SVG units. Prefers the largest font size that fits,
 * wraps to two or three lines at word boundaries when that helps, and finally
 * truncates with an ellipsis rather than ever going below `minFontSize`.
 * `maxHeight` (optional) caps the total height of the wrapped block.
 */
export function fitText(
  text: string,
  maxWidth: number,
  options: { maxFontSize: number; minFontSize: number; maxLines?: 1 | 2 | 3; maxHeight?: number },
): FittedText {
  const { maxFontSize, minFontSize, maxLines = 2, maxHeight } = options;
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean) return { lines: [], fontSize: minFontSize };

  const candidates: string[][] = [[clean]];
  if (maxLines >= 2) {
    const two = splitLines(clean, 2);
    if (two) candidates.push(two);
  }
  if (maxLines >= 3) {
    const three = splitLines(clean, 3);
    if (three) candidates.push(three);
  }

  let best = candidates[0];
  let bestSize = -1;
  for (const lines of candidates) {
    const longest = Math.max(...lines.map((l) => l.length));
    let size = Math.min(maxFontSize, maxWidth / (longest * CHAR_WIDTH_EM));
    if (maxHeight) size = Math.min(size, maxHeight / (lines.length * LINE_HEIGHT_EM));
    // strictly greater: ties keep the earlier (fewer lines) candidate
    if (size > bestSize + 0.001) {
      best = lines;
      bestSize = size;
    }
  }

  if (bestSize >= minFontSize) return { lines: best, fontSize: round(bestSize) };

  const maxChars = Math.floor(maxWidth / (minFontSize * CHAR_WIDTH_EM));
  return { lines: best.map((l) => truncate(l, maxChars)), fontSize: minFontSize };
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * The wordmark shown on the pack. If the product name already ends with or
 * contains the strength ("Napa 500mg"), the strength is dropped from the name
 * because the label prints it on its own line.
 */
export function getWordmark(name: string, strength: string): string {
  const base = name.trim();
  const s = strength.trim();
  if (!s) return base;
  const stripped = base
    .replace(new RegExp(escapeRegExp(s), 'i'), '')
    .replace(/\s+/g, ' ')
    .replace(/\s+\)/g, ')')
    .replace(/\(\s+/g, '(')
    .trim();
  return stripped.length > 0 ? stripped : base;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// --- Accessibility -----------------------------------------------------------

const FORM_LABELS: Record<string, string> = {
  other: 'medicine',
};

interface PackDescriptionFields {
  name: string;
  strength?: string;
  dosageForm?: string;
}

/** "<name> <strength> <form>" (strength omitted if the name already has it). */
function describeProduct(fields: PackDescriptionFields): string {
  const name = fields.name.trim();
  const strength = (fields.strength ?? '').trim();
  const form = (fields.dosageForm ?? '').trim().toLowerCase();
  const parts = [name];
  if (strength && !name.toLowerCase().includes(strength.toLowerCase())) parts.push(strength);
  if (form) parts.push(FORM_LABELS[form] ?? form);
  return parts.join(' ');
}

/** "<name> <strength> <form> pack (illustration)" (strength omitted if the name already has it). */
export function getPackAriaLabel(fields: PackDescriptionFields, view: PackView = 'front'): string {
  const base = `${describeProduct(fields)} pack (illustration)`;
  return view === 'front' ? base : `${base}, ${getViewLabel(getPackShape(fields.dosageForm), view)}`;
}

/** Alt text for a real photograph of the product, e.g. "Napa 500mg tablet photo". */
export function getPackPhotoAlt(fields: PackDescriptionFields): string {
  return `${describeProduct(fields)} photo`;
}

/** Human label of a gallery view. */
export function getViewLabel(shape: PackShape, view: PackView): string {
  if (view === 'front') return 'front view';
  if (view === 'side') return 'back view';
  return shape === 'tablet' || shape === 'capsule' ? 'blister view' : 'close-up view';
}

export const PACK_VIEWS: readonly PackView[] = ['front', 'open', 'side'];

// --- Misc --------------------------------------------------------------------

/** Detail level used for each MedicineImage size. */
export function getDetailForSize(size: 'xs' | 'sm' | 'md' | 'lg'): PackDetail {
  if (size === 'lg') return 'full';
  if (size === 'sm') return 'standard';
  return 'minimal';
}

/** Deterministic pseudo barcode (decorative only, encodes nothing). */
export function getBarcodeBars(seed: string, count = 30): { x: number; w: number }[] {
  let state = hashString(seed || 'pack') || 1;
  const next = () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; i < count; i++) {
    const w = 1 + Math.floor(next() * 3);
    if (i % 2 === 0) bars.push({ x, w });
    x += w;
  }
  return bars;
}

/**
 * Only absolute https URLs count as real photographs. Plain http would be mixed
 * content on an https page, and relative values such as
 * "/images/products/placeholder.jpg" are legacy placeholders without files
 * behind them, so both keep rendering the illustration.
 */
export function isRealImageUrl(src: string | undefined | null): src is string {
  return typeof src === 'string' && /^https:\/\//i.test(src.trim());
}

// --- Layout (shared by the full and the minimal renderer) ---------------------------

export type ItemShape = Exclude<PackShape, 'tablet' | 'capsule'>;

export interface Placement {
  /** x of the item origin (ground centre) */
  x: number;
  s: number;
  /** Local x of the item's visual centre (used to centre close-ups) */
  cx?: number;
}

export const FRONT_ITEMS: Record<ItemShape, Placement> = {
  bottle: { x: 292, s: 0.95 },
  dropper: { x: 292, s: 1.02 },
  injection: { x: 296, s: 0.92 },
  tube: { x: 290, s: 0.7 },
  inhaler: { x: 259, s: 0.92 },
  sachet: { x: 292, s: 0.95 },
  spray: { x: 285, s: 0.95 },
  device: { x: 292, s: 0.95 },
  generic: { x: 292, s: 1.1 },
};

export const OPEN_ITEMS: Record<ItemShape, Placement> = {
  bottle: { x: 200, s: 1.3, cx: 37 },
  dropper: { x: 200, s: 1.4, cx: 12 },
  injection: { x: 200, s: 1.55, cx: -8 },
  tube: { x: 200, s: 1.15, cx: 20 },
  inhaler: { x: 200, s: 1.35, cx: 36 },
  sachet: { x: 200, s: 1.65, cx: 0 },
  spray: { x: 200, s: 1.4, cx: 15 },
  device: { x: 200, s: 1.45, cx: 0 },
  generic: { x: 200, s: 1.9, cx: 0 },
};
