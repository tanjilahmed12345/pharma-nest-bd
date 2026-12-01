import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Newer Node versions ship an experimental global `localStorage` getter that returns
// undefined without --localstorage-file, and it hides happy-dom's. Tests that touch
// localStorage get a small in-memory Storage instead.
if (typeof globalThis.localStorage === 'undefined') {
  class MemoryStorage {
    #data = new Map<string, string>();
    get length() {
      return this.#data.size;
    }
    key(index: number) {
      return [...this.#data.keys()][index] ?? null;
    }
    getItem(key: string) {
      return this.#data.get(String(key)) ?? null;
    }
    setItem(key: string, value: string) {
      this.#data.set(String(key), String(value));
    }
    removeItem(key: string) {
      this.#data.delete(String(key));
    }
    clear() {
      this.#data.clear();
    }
  }
  Object.defineProperty(globalThis, 'Storage', { value: MemoryStorage, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true, writable: true });
}

// Vitest globals are off, so RTL cannot register its own auto-cleanup.
afterEach(() => {
  cleanup();
});
