import {
  createBrowserRouter,
  redirect,
  type DataRouter,
  type LoaderFunction,
  type RouteObject,
} from 'react-router';

import { RulesPage } from '../features/rules/RulesPage.tsx';
import { queryClient } from '../shared/query-client.ts';
import { keepInvitation } from '../shared/session/invitation.ts';
import { restoreSession, takeSessionEnd, useSession } from '../shared/session/session.ts';
import { Wall } from '../shared/ui/Wall.tsx';
import { ErrorPage } from './ErrorPage.tsx';
import { NotFoundPage } from './NotFoundPage.tsx';
import { loginPath, NOTICE_PARAM, PATHS } from './paths.ts';
import { RootLayout } from './RootLayout.tsx';
import { StartPage } from './StartPage.tsx';

const startLoader: LoaderFunction = async () => {
  await restoreSession();
  const endedBy = takeSessionEnd();
  return endedBy ? redirect(loginPath(endedBy)) : null;
};

/** For pages that only a signed-in player can use. */
const playerLoader: LoaderFunction = async () => {
  await restoreSession();
  const endedBy = takeSessionEnd();
  if (endedBy) return redirect(loginPath(endedBy));
  return useSession.getState().status === 'player' ? null : redirect(PATHS.login);
};

/** The link of a room is often the first thing a new player opens: they come back to it later. */
const roomLoader: LoaderFunction = async (args) => {
  const answer: unknown = await playerLoader(args);
  if (answer && args.params['code']) keepInvitation(args.params['code']);
  return answer;
};

/** For pages that make no sense to a signed-in player. */
const guestLoader: LoaderFunction = async ({ url }) => {
  // When the server cannot be asked, the form opens and reports it itself.
  await restoreSession().catch(() => {});
  const endedBy = takeSessionEnd();
  // A notice in the address already says why, and more exactly.
  const isPlainLogin = url.pathname === PATHS.login && !url.searchParams.has(NOTICE_PARAM);
  if (endedBy && isPlainLogin) return redirect(loginPath(endedBy));
  return useSession.getState().status === 'player' ? redirect(PATHS.home) : null;
};

export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    ErrorBoundary: ErrorPage,
    HydrateFallback: () => <Wall>{null}</Wall>,
    children: [
      { path: PATHS.home, loader: startLoader, Component: StartPage },
      { path: PATHS.rules, Component: RulesPage },
      {
        path: PATHS.privacy,
        lazy: async () => ({
          Component: (await import('../features/privacy/PrivacyPage.tsx')).PrivacyPage,
        }),
      },
      {
        path: PATHS.createRoom,
        loader: playerLoader,
        lazy: async () => ({
          Component: (await import('../features/lobby/CreateRoomPage.tsx')).CreateRoomPage,
        }),
      },
      {
        path: PATHS.profile,
        loader: playerLoader,
        lazy: async () => ({
          Component: (await import('../features/profile/ProfilePage.tsx')).ProfilePage,
        }),
      },
      {
        path: PATHS.security,
        loader: playerLoader,
        lazy: async () => ({
          Component: (await import('../features/profile/SecurityPage.tsx')).SecurityPage,
        }),
      },
      {
        path: PATHS.login,
        loader: guestLoader,
        lazy: async () => ({
          Component: (await import('../features/auth/LoginPage.tsx')).LoginPage,
        }),
      },
      {
        path: PATHS.register,
        loader: guestLoader,
        lazy: async () => ({
          Component: (await import('../features/auth/RegisterPage.tsx')).RegisterPage,
        }),
      },
      {
        path: PATHS.forgot,
        loader: guestLoader,
        lazy: async () => ({
          Component: (await import('../features/auth/ForgotPasswordPage.tsx')).ForgotPasswordPage,
        }),
      },
      // Links from emails work for signed-in players too.
      {
        path: PATHS.activate,
        lazy: async () => ({
          Component: (await import('../features/auth/NewPasswordPage.tsx')).ActivatePage,
        }),
      },
      {
        path: PATHS.reset,
        lazy: async () => ({
          Component: (await import('../features/auth/NewPasswordPage.tsx')).ResetPasswordPage,
        }),
      },
      {
        path: PATHS.confirmEmail,
        lazy: async () => ({
          Component: (await import('../features/auth/ConfirmEmailPage.tsx')).ConfirmEmailPage,
        }),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
  // Outside the common layout: a lobby has a header of its own.
  {
    path: PATHS.room,
    loader: roomLoader,
    ErrorBoundary: ErrorPage,
    HydrateFallback: () => <Wall>{null}</Wall>,
    lazy: async () => ({
      Component: (await import('../features/lobby/RoomPage.tsx')).RoomPage,
    }),
  },
];

/** Leaves the player's pages when the session ends while the app is open. */
export function followSession(router: DataRouter): () => void {
  return useSession.subscribe(({ status }, previous) => {
    if (previous.status !== 'player' || status !== 'guest') return;
    queryClient.clear();
    const endedBy = takeSessionEnd();
    void router.navigate(endedBy ? loginPath(endedBy) : PATHS.home);
  });
}

export const createRouter = () => createBrowserRouter(routes);
