import { create } from 'zustand';
import { findDistrict } from '@/lib/delivery';
import { STORAGE_KEYS } from '@/lib/storage/storage-keys';

interface DeliveryState {
  /** Canonical district name (geo data) the shopper chose, or null. */
  district: string | null;
  /** True once localStorage has been read, so UIs can avoid a flash of "choose district". */
  isLoaded: boolean;
  load: () => void;
  setDistrict: (district: string | null) => void;
}

/** The choice is a convenience: storage can be blocked or full, so every access is guarded. */
function readStored(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(STORAGE_KEYS.DELIVERY_DISTRICT);
    if (!raw) return null;
    // Re-validate against the geo data so a stale or tampered value cannot reach pricing.
    return findDistrict(JSON.parse(raw))?.name ?? null;
  } catch {
    return null;
  }
}

function writeStored(district: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (district) window.localStorage.setItem(STORAGE_KEYS.DELIVERY_DISTRICT, JSON.stringify(district));
    else window.localStorage.removeItem(STORAGE_KEYS.DELIVERY_DISTRICT);
  } catch {
    // Private mode or quota: keep the in-memory choice for this session.
  }
}

export const useDeliveryStore = create<DeliveryState>((set, get) => ({
  district: null,
  isLoaded: false,

  load: () => {
    if (get().isLoaded) return;
    set({ district: readStored(), isLoaded: true });
  },

  setDistrict: (district) => {
    const canonical = district ? (findDistrict(district)?.name ?? null) : null;
    writeStored(canonical);
    set({ district: canonical, isLoaded: true });
  },
}));
