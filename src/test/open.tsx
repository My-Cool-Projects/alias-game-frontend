import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { StrictMode } from 'react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { onTestFinished } from 'vitest';

import { followSession, routes } from '../app/router.tsx';
import { queryClient } from '../shared/query-client.ts';

/** Opens the app at an address, as main.tsx does. */
export function open(path: string, table = routes) {
  const router = createMemoryRouter(table, { initialEntries: [path] });
  onTestFinished(followSession(router));
  render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  );
  return router;
}
