import { describe, expect, it } from 'vitest';
import {
  MAX_FILES,
  MAX_FILE_BYTES,
  MAX_IMAGE_EDGE,
  dataUrlByteSize,
  fitWithin,
  formatFileSize,
  interpolate,
  sniffFileKind,
  validateSelection,
  type FileCandidate,
} from './prescription-files';
import { getPrescriptionPages, isRenderableDataUrl } from './prescription-pages';

const bytes = (...b: number[]) => new Uint8Array(b);
const ascii = (s: string) => Array.from(s).map((c) => c.charCodeAt(0));

const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d);
const WEBP = bytes(...ascii('RIFF'), 1, 2, 3, 4, ...ascii('WEBP'));
const PDF = bytes(...ascii('%PDF-1.7'));
const HEIC = bytes(0, 0, 0, 0x18, ...ascii('ftyp'), ...ascii('heic'));
const EXE = bytes(0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0);

const file = (name: string, header: Uint8Array, size = 1000, signature = name): FileCandidate => ({
  name,
  size,
  header,
  signature,
});

describe('sniffFileKind (magic bytes)', () => {
  it.each([
    ['jpeg', JPEG],
    ['png', PNG],
    ['webp', WEBP],
    ['pdf', PDF],
    ['heic', HEIC],
  ] as const)('recognises %s', (kind, header) => {
    expect(sniffFileKind(header)).toBe(kind);
  });

  it('recognises other HEIF brands', () => {
    expect(sniffFileKind(bytes(0, 0, 0, 0x18, ...ascii('ftyp'), ...ascii('mif1')))).toBe('heic');
  });

  it('rejects unknown, truncated and empty content', () => {
    expect(sniffFileKind(EXE)).toBeNull();
    expect(sniffFileKind(bytes(0xff, 0xd8))).toBeNull();
    expect(sniffFileKind(bytes(...ascii('RIFF'), 1, 2, 3, 4, ...ascii('WAVE')))).toBeNull();
    expect(sniffFileKind(bytes(0, 0, 0, 0x18, ...ascii('ftyp'), ...ascii('mp42')))).toBeNull();
    expect(sniffFileKind(bytes())).toBeNull();
  });

  it('ignores the file name: only content decides', () => {
    // An .exe renamed to .jpg is rejected because the header says so, not the extension.
    const result = validateSelection([file('prescription.jpg', EXE)]);
    expect(result.rejected).toEqual([{ fileName: 'prescription.jpg', code: 'bad_type' }]);
    // A real PNG with a wrong extension is accepted and identified as png.
    const ok = validateSelection([file('scan.txt', PNG)]);
    expect(ok.accepted).toEqual([0]);
    expect(ok.acceptedKinds).toEqual(['png']);
  });
});

describe('validateSelection', () => {
  it('accepts valid files of every type, in order', () => {
    const r = validateSelection([file('a.jpg', JPEG), file('b.pdf', PDF), file('c.webp', WEBP)]);
    expect(r.accepted).toEqual([0, 1, 2]);
    expect(r.acceptedKinds).toEqual(['jpeg', 'pdf', 'webp']);
    expect(r.rejected).toEqual([]);
  });

  it('enforces the 5 MB limit per file (inclusive)', () => {
    const r = validateSelection([
      file('exact.jpg', JPEG, MAX_FILE_BYTES),
      file('over.jpg', JPEG, MAX_FILE_BYTES + 1),
    ]);
    expect(r.accepted).toEqual([0]);
    expect(r.rejected).toEqual([{ fileName: 'over.jpg', code: 'too_large' }]);
  });

  it('rejects empty files', () => {
    expect(validateSelection([file('e.jpg', JPEG, 0)]).rejected[0].code).toBe('empty');
  });

  it('caps the total at MAX_FILES, counting files already added', () => {
    expect(MAX_FILES).toBe(4);
    const five = ['1', '2', '3', '4', '5'].map((n) => file(`${n}.jpg`, JPEG));
    const r = validateSelection(five);
    expect(r.accepted).toEqual([0, 1, 2, 3]);
    expect(r.rejected).toEqual([{ fileName: '5.jpg', code: 'too_many' }]);

    const withExisting = validateSelection([file('x.jpg', JPEG), file('y.jpg', JPEG)], { count: 3 });
    expect(withExisting.accepted).toEqual([0]);
    expect(withExisting.rejected).toEqual([{ fileName: 'y.jpg', code: 'too_many' }]);
  });

  it('does not let a rejected file use up a slot', () => {
    const r = validateSelection([file('bad.exe', EXE), ...['1', '2', '3', '4'].map((n) => file(`${n}.png`, PNG))]);
    expect(r.accepted).toEqual([1, 2, 3, 4]);
    expect(r.rejected).toEqual([{ fileName: 'bad.exe', code: 'bad_type' }]);
  });

  it('rejects a file that is already added, and a duplicate within the same selection', () => {
    const r = validateSelection([file('a.jpg', JPEG, 10, 'sig-a'), file('a-copy.jpg', JPEG, 10, 'sig-a')], {
      count: 1,
      signatures: ['sig-b'],
    });
    expect(r.accepted).toEqual([0]);
    expect(r.rejected).toEqual([{ fileName: 'a-copy.jpg', code: 'duplicate' }]);
    const again = validateSelection([file('b.jpg', JPEG, 10, 'sig-b')], { count: 1, signatures: ['sig-b'] });
    expect(again.rejected[0].code).toBe('duplicate');
  });
});

describe('fitWithin (downscale math)', () => {
  it('caps the long edge at 1600 and keeps the aspect ratio (landscape)', () => {
    expect(MAX_IMAGE_EDGE).toBe(1600);
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200, scale: 0.4 });
  });

  it('caps the long edge for portrait images', () => {
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600, scale: 0.4 });
  });

  it('never upscales and leaves exactly-1600 images alone', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600, scale: 1 });
    expect(fitWithin(1600, 900)).toEqual({ width: 1600, height: 900, scale: 1 });
  });

  it('rounds to whole pixels and never returns 0', () => {
    const r = fitWithin(10000, 3);
    expect(r.width).toBe(1600);
    expect(r.height).toBe(1);
    const odd = fitWithin(3333, 2222);
    expect(odd.width).toBe(1600);
    expect(Number.isInteger(odd.height)).toBe(true);
    expect(odd.height).toBe(Math.round((2222 * 1600) / 3333));
  });

  it('accepts a custom edge and tolerates bad input', () => {
    expect(fitWithin(2000, 1000, 500)).toEqual({ width: 500, height: 250, scale: 0.25 });
    expect(fitWithin(0, 0)).toEqual({ width: 1, height: 1, scale: 1 });
    expect(fitWithin(NaN, 10)).toEqual({ width: 1, height: 1, scale: 1 });
  });
});

describe('small helpers', () => {
  it('interpolate replaces known placeholders only', () => {
    expect(interpolate('{name} is over {size} MB', { name: 'a.jpg', size: 5 })).toBe('a.jpg is over 5 MB');
    expect(interpolate('{x} {y}', { x: 1 })).toBe('1 {y}');
  });

  it('formatFileSize', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('dataUrlByteSize decodes base64 length', () => {
    expect(dataUrlByteSize('data:text/plain;base64,aGVsbG8=')).toBe(5);
    expect(dataUrlByteSize('data:text/plain;base64,aGVsbA==')).toBe(4);
    expect(dataUrlByteSize('nope')).toBe(0);
  });
});

describe('getPrescriptionPages', () => {
  const dataJpeg = 'data:image/jpeg;base64,/9j/4AAQ';
  it('uses pages when present and drops anything that is not a safe data URL', () => {
    const pages = getPrescriptionPages({
      imageUrl: dataJpeg,
      fileName: 'a.jpg',
      pages: [
        { fileName: 'a.jpg', mimeType: 'image/jpeg', size: 1, dataUrl: dataJpeg },
        { fileName: 'evil', mimeType: 'text/html', size: 1, dataUrl: 'javascript:alert(1)' },
      ],
    });
    expect(pages.map((p) => p.fileName)).toEqual(['a.jpg']);
  });

  it('falls back to a data-URL imageUrl for older records', () => {
    const pages = getPrescriptionPages({ imageUrl: dataJpeg, fileName: 'old.jpg' });
    expect(pages).toHaveLength(1);
    expect(pages[0].mimeType).toBe('image/jpeg');
  });

  it('returns no pages for the old dead mock paths', () => {
    expect(getPrescriptionPages({ imageUrl: '/prescriptions/mock-1.jpg', fileName: 'x.jpg' })).toEqual([]);
    expect(isRenderableDataUrl('https://tracker.example/x.png')).toBe(false);
    expect(isRenderableDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
  });
});
