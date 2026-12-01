import {
  JPEG_QUALITY,
  MAX_IMAGE_EDGE,
  dataUrlByteSize,
  fitWithin,
  type PrescriptionFileKind,
} from './prescription-files';

export interface ProcessedPage {
  dataUrl: string;
  mimeType: string;
  /** Bytes of the stored (processed) file. */
  size: number;
}

export type ProcessFile = (file: File, kind: PrescriptionFileKind) => Promise<ProcessedPage>;

/** Raised when the browser cannot decode an image (e.g. HEIC outside Safari, or a corrupt file). */
export class ImageDecodeError extends Error {
  constructor(message = 'Could not decode image') {
    super(message);
    this.name = 'ImageDecodeError';
  }
}

/** If a page is still above this many base64 characters, retry at lower JPEG quality. */
const TARGET_DATA_URL_CHARS = 900_000;
const QUALITY_STEPS = [JPEG_QUALITY, 0.7, 0.6];

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ImageDecodeError());
    };
    img.src = url;
  });
}

/** Scales to MAX_IMAGE_EDGE on the long edge and re-encodes as JPEG via canvas. */
async function downscaleImage(file: Blob): Promise<ProcessedPage> {
  const img = await loadImage(file);
  const { width, height } = fitWithin(img.naturalWidth, img.naturalHeight, MAX_IMAGE_EDGE);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ImageDecodeError('Canvas is not available');
  // JPEG has no alpha: paint white first so transparent PNG/WebP areas do not turn black.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let dataUrl = '';
  for (const quality of QUALITY_STEPS) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= TARGET_DATA_URL_CHARS) break;
  }
  if (!dataUrl.startsWith('data:image/jpeg')) throw new ImageDecodeError('Could not encode image');
  return { dataUrl, mimeType: 'image/jpeg', size: dataUrlByteSize(dataUrl) };
}

/** Default processor: images are downscaled to JPEG, PDFs are stored as-is (as a data URL). */
export const processPrescriptionFile: ProcessFile = async (file, kind) => {
  if (kind === 'pdf') {
    // The browser may label the data URL octet-stream when file.type is empty; we sniffed it as a PDF.
    const dataUrl = (await readAsDataUrl(file)).replace(/^data:[^;,]*/, 'data:application/pdf');
    return { dataUrl, mimeType: 'application/pdf', size: file.size };
  }
  return downscaleImage(file);
};
