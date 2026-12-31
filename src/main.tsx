// First: it must run before any schema is made.
import './shared/zod-setup.ts';

import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';

import '@fontsource-variable/manrope';
import './index.css';
import './i18n/index.ts';
import { createRouter, followSession } from './app/router.tsx';
import { followGame } from './features/game/live-game.ts';
import { followRoom } from './features/lobby/live-room.ts';
import { queryClient } from './shared/query-client.ts';
import { restoreSession } from './shared/session/session.ts';
import { followProfileLanguage } from './shared/session/use-profile.ts';
import { keepConnected } from './shared/socket/game-socket.ts';

const router = createRouter();
followSession(router);
followProfileLanguage();
followRoom();
followGame();
keepConnected();
// Pages without a loader need the session as well, for the header. Those with one report errors.
restoreSession().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
