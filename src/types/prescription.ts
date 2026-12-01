import { PrescriptionStatus } from './common';

/** One uploaded page of a prescription (a downscaled image or a PDF), stored as a data URL in the demo. */
export interface PrescriptionPage {
  fileName: string;
  /** MIME type of the stored data URL: image/jpeg or application/pdf. */
  mimeType: string;
  /** Size in bytes of the stored (processed) file. */
  size: number;
  /** data: URL (the CSP only allows 'self' data: blob: for images). */
  dataUrl: string;
}

export interface Prescription {
  id: string;
  userId: string;
  orderId?: string;
  /**
   * Legacy single-file field. New demo records keep their files only in `pages` and store ''
   * here (the first page is not stored twice). Older records have a data URL or a dead mock
   * path; the API/DB column holds a hosted URL after Phase 2. Never read it directly for
   * display: use getPrescriptionPages(), which handles every shape.
   */
  imageUrl: string;
  /** All uploaded pages in order (up to 4). Older records only have imageUrl. */
  pages?: PrescriptionPage[];
  fileName: string;
  patientName: string;
  doctorName: string;
  issueDate: string;
  notes?: string;
  status: PrescriptionStatus;
  pharmacistNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionUploadPayload {
  imageFile?: File;
  patientName: string;
  doctorName: string;
  issueDate: string;
  notes?: string;
}

/**
 * What callers hand to the prescription repository/service to create a record.
 * `imageUrl` is only for a legacy single-file record; when `pages` is present it is ignored and stored as ''.
 */
export type PrescriptionCreateInput = Omit<Prescription, 'id' | 'createdAt' | 'updatedAt' | 'imageUrl'> & {
  imageUrl?: string;
};
