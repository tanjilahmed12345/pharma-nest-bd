import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prescriptionService } from '@/services/prescription';
import { STORAGE_KEYS } from '@/lib/storage/storage-keys';
import { getPrescriptionPages } from '@/components/prescription/prescription-pages';
import { PrescriptionStatus, type Prescription, type PrescriptionPage } from '@/types';

// A recognisable payload, so we can count how many times it is stored.
const FIRST = 'data:image/jpeg;base64,FIRSTPAGEPAYLOAD';
const pages: PrescriptionPage[] = [
  { fileName: 'front.jpg', mimeType: 'image/jpeg', size: 3, dataUrl: FIRST },
  { fileName: 'back.jpg', mimeType: 'image/jpeg', size: 3, dataUrl: 'data:image/jpeg;base64,SECONDPAGE' },
];

const base = {
  userId: 'u1',
  fileName: 'front.jpg',
  patientName: 'Rahim',
  doctorName: 'Dr Karim',
  issueDate: '2026-11-30',
  status: PrescriptionStatus.PENDING,
};

const occurrences = (haystack: string, needle: string) => haystack.split(needle).length - 1;

describe('prescription storage keeps the first page once', () => {
  // Node's own (experimental) global localStorage can shadow happy-dom's, so use an explicit in-memory Storage.
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const raw = () => store.get(STORAGE_KEYS.PRESCRIPTIONS) ?? '';

  it('stores imageUrl as an empty marker when pages exist, and the data URL once', async () => {
    const created = await prescriptionService.uploadPrescription({ ...base, pages });

    expect(created.imageUrl).toBe('');
    expect(occurrences(raw(), FIRST)).toBe(1);
    const loaded = await prescriptionService.getPrescriptionById(created.id);
    expect(loaded.imageUrl).toBe('');
    expect(loaded.pages).toEqual(pages);
  });

  it('ignores a caller-supplied imageUrl when pages exist (no second copy sneaks in)', async () => {
    const created = await prescriptionService.uploadPrescription({ ...base, pages, imageUrl: FIRST });

    expect(created.imageUrl).toBe('');
    expect(occurrences(raw(), FIRST)).toBe(1);
  });

  it('readers still get every page through getPrescriptionPages', async () => {
    const created = await prescriptionService.uploadPrescription({ ...base, pages });
    expect(getPrescriptionPages(created)).toEqual(pages);
  });

  it('keeps a legacy imageUrl for a record without pages', async () => {
    const created = await prescriptionService.uploadPrescription({ ...base, imageUrl: FIRST });

    expect(created.imageUrl).toBe(FIRST);
    expect(getPrescriptionPages(created)).toHaveLength(1);
    expect(occurrences(raw(), FIRST)).toBe(1);
  });

  it('requestRefill reuses the pages without adding an imageUrl copy', async () => {
    const original = await prescriptionService.uploadPrescription({ ...base, pages });
    await prescriptionService.updatePrescriptionStatus(original.id, PrescriptionStatus.APPROVED);

    const refill = await prescriptionService.requestRefill(original.id);

    expect(refill.id).not.toBe(original.id);
    expect(refill.status).toBe(PrescriptionStatus.PENDING);
    expect(refill.imageUrl).toBe('');
    expect(refill.pages).toEqual(pages);
    // One copy of the page data per record (the refill is its own record), none extra via imageUrl.
    const saved = JSON.parse(raw()) as Prescription[];
    expect(saved).toHaveLength(2);
    expect(occurrences(raw(), FIRST)).toBe(2);
    expect(saved.every((p) => p.imageUrl === '')).toBe(true);
  });

  it('requestRefill on a legacy record carries its single imageUrl copy', async () => {
    const original = await prescriptionService.uploadPrescription({ ...base, imageUrl: FIRST });
    await prescriptionService.updatePrescriptionStatus(original.id, PrescriptionStatus.APPROVED);

    const refill = await prescriptionService.requestRefill(original.id);

    expect(refill.imageUrl).toBe(FIRST);
    expect(getPrescriptionPages(refill)).toHaveLength(1);
  });

  it('requestRefill refuses a prescription that is not approved', async () => {
    const original = await prescriptionService.uploadPrescription({ ...base, pages });
    await expect(prescriptionService.requestRefill(original.id)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });
});
