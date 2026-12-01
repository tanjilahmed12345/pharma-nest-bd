'use client';

import { useEffect } from 'react';

// Shared by every open surface, so stacked layers (a ConfirmDialog over a Modal,
// a Modal over a Drawer) release the lock only when the last one closes, whatever
// order they close in.
let locks = 0;
let savedOverflow = '';

/** Locks page scroll (body overflow: hidden) while `active`. Safe to use from several surfaces at once. */
export function useBodyScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    if (locks === 0) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) document.body.style.overflow = savedOverflow;
    };
  }, [active]);
}
