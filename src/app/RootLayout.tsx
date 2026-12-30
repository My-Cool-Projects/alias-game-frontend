import { Outlet } from 'react-router';

import { PageFrame } from './PageFrame.tsx';
import { SiteHeader } from './SiteHeader.tsx';

export function RootLayout() {
  return (
    <PageFrame header={<SiteHeader />}>
      <Outlet />
    </PageFrame>
  );
}
