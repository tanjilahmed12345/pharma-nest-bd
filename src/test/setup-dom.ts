import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Vitest globals are off, so RTL cannot register its own auto-cleanup.
afterEach(() => {
  cleanup();
});
