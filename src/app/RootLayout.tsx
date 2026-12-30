import { useTranslation } from 'react-i18next';
import { Link, Outlet, ScrollRestoration } from 'react-router';

import { useSession } from '../shared/session/session.ts';
import { ConnectionNotice } from '../shared/socket/ConnectionNotice.tsx';
import { ButtonLink } from '../shared/ui/ButtonLink.tsx';
import { LanguageMenu } from '../shared/ui/LanguageMenu.tsx';
import { Wall } from '../shared/ui/Wall.tsx';
import { PATHS } from './paths.ts';

export function RootLayout() {
  const { t } = useTranslation();
  const isGuest = useSession(({ status }) => status === 'guest');
  return (
    <Wall>
      <header className="flex items-center gap-2.5">
        <div className="flex-1">
          <Link
            to={PATHS.home}
            aria-label={t('brandHome')}
            className="wall-text relative z-2 inline-block -rotate-3 text-[2.6rem] leading-none text-sun"
          >
            {t('brand')}
          </Link>
        </div>
        <LanguageMenu />
        {isGuest && (
          <ButtonLink to={PATHS.login} variant="light">
            {t('login')}
          </ButtonLink>
        )}
      </header>
      <ConnectionNotice />
      <main className="flex flex-1 flex-col gap-5">
        <Outlet />
      </main>
      <ScrollRestoration />
    </Wall>
  );
}
