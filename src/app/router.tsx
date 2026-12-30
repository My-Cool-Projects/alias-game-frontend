import { createBrowserRouter, type RouteObject } from 'react-router';

import { LandingPage } from '../features/landing/LandingPage.tsx';
import { RulesPage } from '../features/rules/RulesPage.tsx';
import { ErrorPage } from './ErrorPage.tsx';
import { NotFoundPage } from './NotFoundPage.tsx';
import { PATHS } from './paths.ts';
import { RootLayout } from './RootLayout.tsx';

export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    ErrorBoundary: ErrorPage,
    children: [
      { path: PATHS.home, Component: LandingPage },
      { path: PATHS.rules, Component: RulesPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
];

export const router = createBrowserRouter(routes);
