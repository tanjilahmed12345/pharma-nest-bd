/**
 * Pure helpers for prescription file handling: type sniffing (magic bytes), selection
 * validation and downscale math. No DOM access, so everything here is unit-testable
 * in the node test project. Canvas work lives in prescription-image.ts.
 */

export const MAX_FILES = 4;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
/** Long-edge cap for stored images; keeps localStorage small. */
export const MAX_IMAGE_EDGE = 1600;
export const JPEG_QUALITY = 0.8;
/** Bytes read from the start of a file to identify it. */
export const SNIFF_BYTES = 16;

export type PrescriptionFileKind = 'jpeg' | 'png' | 'webp' | 'heic' | 'pdf';

/** Broad accept so mobile pickers offer camera/gallery; the real check is the magic-byte sniff. */
export const ACCEPT_ATTRIBUTE = 'image/*,application/pdf';

const HEIC_BRANDS = ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1', 'heif'];

const ascii = (bytes: Uint8Array, start: number, end: number) =>
  String.fromCharCode(...Array.from(bytes.subarray(start, end)));

/** Identifies a file from its first bytes. Returns null for anything that is not an allowed type. */
export function sniffFileKind(bytes: Uint8Array): PrescriptionFileKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (
    bytes.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)
  ) {
    return 'png';
  }
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return 'webp';
  if (bytes.length >= 5 && ascii(bytes, 0, 5) === '%PDF-') return 'pdf';
  if (bytes.length >= 12 && ascii(bytes, 4, 8) === 'ftyp' && HEIC_BRANDS.includes(ascii(bytes, 8, 12))) {
    return 'heic';
  }
  return null;
}

export type FileRejectionCode = 'empty' | 'too_large' | 'bad_type' | 'too_many' | 'duplicate';

export interface FileRejection {
  fileName: string;
  code: FileRejectionCode;
}

export interface FileCandidate {
  name: string;
  size: number;
  /** First SNIFF_BYTES bytes of the file. */
  header: Uint8Array;
  /** Stable identity used to catch re-adding the same file (name + size + lastModified). */
  signature?: string;
}

export interface SelectionResult {
  /** Indexes into the candidates array that may be added, in order. */
  accepted: number[];
  /** Sniffed kind for each accepted index (same order). */
  acceptedKinds: PrescriptionFileKind[];
  rejected: FileRejection[];
}

/**
 * Validates newly selected files against the ones already added.
 * Order of checks per file: duplicate, empty, size, magic bytes, then the page cap.
 */
export function validateSelection(
  candidates: FileCandidate[],
  existing: { count: number; signatures?: string[] } = { count: 0 }
): SelectionResult {
  const accepted: number[] = [];
  const acceptedKinds: PrescriptionFileKind[] = [];
  const rejected: FileRejection[] = [];
  const seen = new Set(existing.signatures ?? []);

  candidates.forEach((file, index) => {
    if (file.signature && seen.has(file.signature)) {
      rejected.push({ fileName: file.name, code: 'duplicate' });
      return;
    }
    if (file.size <= 0) {
      rejected.push({ fileName: file.name, code: 'empty' });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      rejected.push({ fileName: file.name, code: 'too_large' });
      return;
    }
    const kind = sniffFileKind(file.header);
    if (!kind) {
      rejected.push({ fileName: file.name, code: 'bad_type' });
      return;
    }
    if (existing.count + accepted.length >= MAX_FILES) {
      rejected.push({ fileName: file.name, code: 'too_many' });
      return;
    }
    if (file.signature) seen.add(file.signature);
    accepted.push(index);
    acceptedKinds.push(kind);
  });

  return { accepted, acceptedKinds, rejected };
}

/** Target size so the long edge is at most `maxEdge`. Never upscales; always at least 1px. */
export function fitWithin(
  width: number,
  height: number,
  maxEdge: number = MAX_IMAGE_EDGE
): { width: number; height: number; scale: number } {
  if (!(width > 0) || !(height > 0)) return { width: 1, height: 1, scale: 1 };
  const longEdge = Math.max(width, height);
  const scale = longEdge > maxEdge ? maxEdge / longEdge : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scale,
  };
}

/** Replaces {placeholders} in a translated string (the t() helper does not interpolate). */
export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Approximate decoded byte size of a base64 data URL. */
export function dataUrlByteSize(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) return 0;
  const b64 = dataUrl.slice(comma + 1);
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}
