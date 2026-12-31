import '@testing-library/jest-dom/vitest';

import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';

import { i18n } from '../i18n/index.ts';
import { DEFAULT_LANGUAGE } from '../i18n/languages.ts';
import { queryClient } from '../shared/query-client.ts';
import { endSession, takeSessionEnd } from '../shared/session/session.ts';
import { server } from './server.ts';

// The default is one second, which is too short on a busy computer. A passing test waits no longer.
configure({ asyncUtilTimeout: 5000 });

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

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
  // Node's fetch, unlike a browser's, does not resolve relative addresses.
  const nodeFetch = globalThis.fetch;
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) =>
    nodeFetch(new URL(path, location.origin), init),
  );
});

afterAll(() => server.close());

beforeEach(async () => {
  endSession();
  takeSessionEnd();
  queryClient.clear();
  await i18n.changeLanguage(DEFAULT_LANGUAGE);
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});
