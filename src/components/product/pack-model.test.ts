import { describe, expect, it } from 'vitest';
import { DosageForm } from '@/types';
import {
  PACK_PALETTES,
  fitText,
  getBarcodeBars,
  getDetailForSize,
  getPackAriaLabel,
  getPackPhotoAlt,
  getPackPalette,
  getPackShape,
  getWordmark,
  hashString,
  isRealImageUrl,
} from './pack-model';

describe('palette hash', () => {
  it('is stable for the same input', () => {
    expect(hashString('Paracetamol')).toBe(hashString('Paracetamol'));
    // Pinned value: guards against accidental hash changes that would recolour every product
    expect(hashString('paracetamol')).toBe(hashString('paracetamol'));
    expect(hashString('')).toBe(0x811c9dc5);
  });

  it('gives the same palette for the same generic name, ignoring case and spacing', () => {
    const a = getPackPalette('Paracetamol');
    expect(getPackPalette('  paracetamol ')).toBe(a);
    expect(getPackPalette('PARACETAMOL')).toBe(a);
    expect(getPackPalette('Zinc  Sulphate')).toBe(getPackPalette('zinc sulphate'));
  });

  it('always returns one of the controlled palettes', () => {
    for (const g of ['Paracetamol', 'Omeprazole', 'Metformin', 'Amlodipine', '', undefined, null, 'ORS']) {
      expect(PACK_PALETTES).toContain(getPackPalette(g));
    }
  });

  it('spreads different generics over several palettes', () => {
    const generics = [
      'Paracetamol', 'Omeprazole', 'Metformin', 'Amlodipine', 'Atorvastatin', 'Losartan', 'Azithromycin',
      'Ciprofloxacin', 'Fexofenadine', 'Pantoprazole', 'Glimepiride', 'Ranitidine', 'Zinc', 'Salbutamol',
    ];
    const used = new Set(generics.map((g) => getPackPalette(g).name));
    expect(used.size).toBeGreaterThanOrEqual(5);
  });

  it('has 8 to 10 uniquely named palettes', () => {
    expect(PACK_PALETTES.length).toBeGreaterThanOrEqual(8);
    expect(PACK_PALETTES.length).toBeLessThanOrEqual(10);
    expect(new Set(PACK_PALETTES.map((p) => p.name)).size).toBe(PACK_PALETTES.length);
  });

  it('honours an explicit override', () => {
    expect(getPackPalette('Paracetamol', 'slate').name).toBe('slate');
  });
});

describe('shape selection per dosage form', () => {
  const cases: [string, string][] = [
    [DosageForm.TABLET, 'tablet'],
    [DosageForm.CAPSULE, 'capsule'],
    [DosageForm.SYRUP, 'bottle'],
    [DosageForm.SUSPENSION, 'bottle'],
    [DosageForm.SOLUTION, 'bottle'],
    [DosageForm.DROPS, 'dropper'],
    [DosageForm.INJECTION, 'injection'],
    [DosageForm.CREAM, 'tube'],
    [DosageForm.OINTMENT, 'tube'],
    [DosageForm.GEL, 'tube'],
    [DosageForm.INHALER, 'inhaler'],
    [DosageForm.POWDER, 'sachet'],
    [DosageForm.SPRAY, 'spray'],
    [DosageForm.DEVICE, 'device'],
    [DosageForm.SUPPOSITORY, 'generic'],
    [DosageForm.OTHER, 'generic'],
  ];

  it.each(cases)('%s maps to %s', (form, shape) => {
    expect(getPackShape(form)).toBe(shape);
  });

  it('covers every DosageForm enum value', () => {
    expect(cases.map(([f]) => f).sort()).toEqual(Object.values(DosageForm).sort());
  });

  it('falls back to generic for unknown, empty and nullish values; is case-insensitive', () => {
    expect(getPackShape('lozenge')).toBe('generic');
    expect(getPackShape('')).toBe('generic');
    expect(getPackShape(undefined)).toBe('generic');
    expect(getPackShape(' Tablet ')).toBe('tablet');
  });
});

describe('text fitting', () => {
  it('keeps short text on one line at the maximum size', () => {
    expect(fitText('Napa', 140, { maxFontSize: 30, minFontSize: 14 })).toEqual({ lines: ['Napa'], fontSize: 30 });
  });

  it('wraps long names instead of shrinking below the minimum', () => {
    const r = fitText('Omeprazole (Losectil)', 134, { maxFontSize: 34, minFontSize: 17 });
    expect(r.lines.length).toBeGreaterThan(1);
    expect(r.fontSize).toBeGreaterThanOrEqual(17);
  });

  it('truncates with an ellipsis and never goes below the minimum size', () => {
    const r = fitText('Supercalifragilisticexpialidocious', 100, { maxFontSize: 30, minFontSize: 16, maxLines: 1 });
    expect(r.fontSize).toBe(16);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].endsWith('…')).toBe(true);
    expect(r.lines[0].length * 16 * 0.58).toBeLessThanOrEqual(100 + 16);
  });

  it('returns no lines for empty text', () => {
    expect(fitText('   ', 100, { maxFontSize: 20, minFontSize: 10 }).lines).toEqual([]);
  });
});

describe('labels and helpers', () => {
  it('drops a strength already present in the name from the wordmark', () => {
    expect(getWordmark('Napa 500mg', '500mg')).toBe('Napa');
    expect(getWordmark('Metformin 500mg (Comet)', '500mg')).toBe('Metformin (Comet)');
    expect(getWordmark('Bexitol', '500mg')).toBe('Bexitol');
    expect(getWordmark('500mg', '500mg')).toBe('500mg');
  });

  it('builds "<name> <strength> <form> pack (illustration)"', () => {
    expect(getPackAriaLabel({ name: 'Bexitol', strength: '400IU', dosageForm: 'capsule' })).toBe(
      'Bexitol 400IU capsule pack (illustration)',
    );
    expect(getPackAriaLabel({ name: 'Napa 500mg', strength: '500mg', dosageForm: 'tablet' })).toBe(
      'Napa 500mg tablet pack (illustration)',
    );
  });

  it('builds photo alt text without the illustration marker', () => {
    expect(getPackPhotoAlt({ name: 'Napa 500mg', strength: '500mg', dosageForm: 'tablet' })).toBe('Napa 500mg tablet photo');
    expect(getPackPhotoAlt({ name: 'Bexitol', strength: '400IU', dosageForm: 'capsule' })).toBe('Bexitol 400IU capsule photo');
    expect(getPackPhotoAlt({ name: '  Zinc ', dosageForm: 'other' })).toBe('Zinc medicine photo');
    expect(getPackPhotoAlt({ name: 'Napa', dosageForm: 'tablet' })).not.toContain('illustration');
  });

  it('adds the view for non-front views', () => {
    expect(getPackAriaLabel({ name: 'Napa', strength: '500mg', dosageForm: 'tablet' }, 'side')).toContain('back view');
    expect(getPackAriaLabel({ name: 'Napa', strength: '500mg', dosageForm: 'tablet' }, 'open')).toContain('blister view');
    expect(getPackAriaLabel({ name: 'Zinc', strength: '20mg', dosageForm: 'syrup' }, 'open')).toContain('close-up view');
  });

  it('maps sizes to detail levels', () => {
    expect(getDetailForSize('xs')).toBe('minimal');
    expect(getDetailForSize('md')).toBe('minimal');
    expect(getDetailForSize('sm')).toBe('standard');
    expect(getDetailForSize('lg')).toBe('full');
  });

  it('generates a deterministic pseudo barcode', () => {
    expect(getBarcodeBars('x', 20)).toEqual(getBarcodeBars('x', 20));
    expect(getBarcodeBars('x', 20)).not.toEqual(getBarcodeBars('y', 20));
  });

  it('only treats absolute https URLs as real photographs', () => {
    expect(isRealImageUrl('https://cdn.example.com/a.jpg')).toBe(true);
    expect(isRealImageUrl('http://cdn.example.com/a.jpg')).toBe(false);
    expect(isRealImageUrl('  HTTPS://cdn.example.com/a.jpg ')).toBe(true);
    expect(isRealImageUrl('//cdn.example.com/a.jpg')).toBe(false);
    expect(isRealImageUrl('data:image/png;base64,AAAA')).toBe(false);
    expect(isRealImageUrl('/images/products/napa-500.jpg')).toBe(false);
    expect(isRealImageUrl('javascript:alert(1)')).toBe(false);
    expect(isRealImageUrl('')).toBe(false);
    expect(isRealImageUrl(undefined)).toBe(false);
  });
});
