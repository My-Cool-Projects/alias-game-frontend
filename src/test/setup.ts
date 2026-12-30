import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import { i18n } from '../i18n/index.ts';
import { DEFAULT_LANGUAGE } from '../i18n/languages.ts';

// jsdom has neither, and Radix and React Router call them.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);
vi.stubGlobal('scrollTo', () => {});
Element.prototype.scrollIntoView = () => {};

beforeEach(async () => {
  await i18n.changeLanguage(DEFAULT_LANGUAGE);
  localStorage.clear();
});

afterEach(cleanup);
