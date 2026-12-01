import type { Prescription, PrescriptionPage } from '@/types';
import { dataUrlByteSize } from './prescription-files';

const SAFE_DATA_URL = /^data:(image\/(jpeg|png|webp|gif)|application\/pdf)[;,]/;

/** Only render stored data URLs of the types we create; never an arbitrary string from storage. */
export function isRenderableDataUrl(url: string | undefined): url is string {
  return typeof url === 'string' && SAFE_DATA_URL.test(url);
}

/**
 * Pages to display for a prescription. New records carry `pages`; older demo records
 * only have `imageUrl`, which is a data URL for some and a dead mock path for others
 * (those yield no pages, so callers show a file icon instead).
 */
export function getPrescriptionPages(p: Pick<Prescription, 'pages' | 'imageUrl' | 'fileName'>): PrescriptionPage[] {
  if (p.pages && p.pages.length > 0) return p.pages.filter((page) => isRenderableDataUrl(page.dataUrl));
  if (isRenderableDataUrl(p.imageUrl)) {
    const mimeType = p.imageUrl.slice(5, p.imageUrl.search(/[;,]/));
    return [{ fileName: p.fileName, mimeType, size: dataUrlByteSize(p.imageUrl), dataUrl: p.imageUrl }];
  }
  return [];
}
