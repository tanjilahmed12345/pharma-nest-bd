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
  imageUrl: string; // first page: data URL (demo) or a hosted URL after Phase 2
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
