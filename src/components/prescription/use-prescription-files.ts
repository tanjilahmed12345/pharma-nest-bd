'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SNIFF_BYTES,
  validateSelection,
  type FileRejectionCode,
  type PrescriptionFileKind,
} from './prescription-files';
import { processPrescriptionFile, type ProcessFile, type ProcessedPage } from './prescription-image';

export interface PrescriptionFileItem {
  id: string;
  name: string;
  /** Size of the original file in bytes (shown to the user). */
  size: number;
  kind: PrescriptionFileKind;
  /** Object URL of the original image for the thumbnail (null for PDF and for HEIC, which browsers cannot render). */
  previewUrl: string | null;
  status: 'processing' | 'ready';
  /** Downscaled image / PDF data URL, set once status is 'ready'. */
  page: ProcessedPage | null;
  signature: string;
}

export interface FileProblem {
  fileName: string;
  code: FileRejectionCode | 'decode';
}

const signatureOf = (file: File) => `${file.name}:${file.size}:${file.lastModified}`;

/**
 * Owns the selected prescription files: validates them (magic bytes, size, count),
 * creates preview object URLs, downscales images, and revokes every object URL on
 * remove and on unmount.
 */
export function usePrescriptionFiles(processFile: ProcessFile = processPrescriptionFile) {
  const [items, setItems] = useState<PrescriptionFileItem[]>([]);
  const [problems, setProblems] = useState<FileProblem[]>([]);
  // The ref mirrors state so async work always sees the latest list (and cleanup can revoke).
  const itemsRef = useRef<PrescriptionFileItem[]>([]);
  const mountedRef = useRef(true);
  const nextIdRef = useRef(0);

  const commit = useCallback((next: PrescriptionFileItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const item of itemsRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const addFiles = useCallback(
    async (fileList: ArrayLike<File>) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const headers = await Promise.all(
        files.map(async (f) => new Uint8Array(await f.slice(0, SNIFF_BYTES).arrayBuffer()))
      );
      if (!mountedRef.current) return;

      const existing = itemsRef.current;
      const result = validateSelection(
        files.map((f, i) => ({ name: f.name, size: f.size, header: headers[i], signature: signatureOf(f) })),
        { count: existing.length, signatures: existing.map((i) => i.signature) }
      );
      setProblems(result.rejected);
      if (result.accepted.length === 0) return;

      const added = result.accepted.map((fileIndex, n) => {
        const file = files[fileIndex];
        const kind = result.acceptedKinds[n];
        const item: PrescriptionFileItem = {
          id: `rxf-${nextIdRef.current++}`,
          name: file.name,
          size: file.size,
          kind,
          previewUrl: kind === 'pdf' || kind === 'heic' ? null : URL.createObjectURL(file),
          status: 'processing',
          page: null,
          signature: signatureOf(file),
        };
        return { item, file };
      });
      commit([...existing, ...added.map((a) => a.item)]);

      await Promise.all(
        added.map(async ({ item, file }) => {
          try {
            const page = await processFile(file, item.kind);
            if (!mountedRef.current) return;
            // Removed while processing: nothing to update.
            if (!itemsRef.current.some((i) => i.id === item.id)) return;
            commit(
              itemsRef.current.map((i) => (i.id === item.id ? { ...i, status: 'ready' as const, page } : i))
            );
          } catch {
            if (!mountedRef.current) return;
            // Already removed by the user (its URL was revoked then): nothing to report.
            if (!itemsRef.current.some((i) => i.id === item.id)) return;
            if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
            commit(itemsRef.current.filter((i) => i.id !== item.id));
            setProblems((prev) => [...prev, { fileName: item.name, code: 'decode' }]);
          }
        })
      );
    },
    [commit, processFile]
  );

  const removeFile = useCallback(
    (id: string) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target) return;
      if (target.previewUrl) URL.revokeObjectURL(target.previewUrl);
      commit(itemsRef.current.filter((i) => i.id !== id));
      setProblems([]);
    },
    [commit]
  );

  const clearProblems = useCallback(() => setProblems([]), []);

  return {
    items,
    problems,
    addFiles,
    removeFile,
    clearProblems,
    isProcessing: items.some((i) => i.status === 'processing'),
  };
}

export type PrescriptionFilesState = ReturnType<typeof usePrescriptionFiles>;
