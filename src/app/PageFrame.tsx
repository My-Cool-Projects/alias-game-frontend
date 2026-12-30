import type { ReactNode } from 'react';
import { ScrollRestoration } from 'react-router';

import { ConnectionNotice } from '../shared/socket/ConnectionNotice.tsx';
import { Wall } from '../shared/ui/Wall.tsx';

/** What every page has: the wall, a header and the notices about the server. */
export function PageFrame({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <Wall>
      {header}
      <ConnectionNotice />
      <main className="flex flex-1 flex-col gap-5">{children}</main>
      <ScrollRestoration />
    </Wall>
  );
}
