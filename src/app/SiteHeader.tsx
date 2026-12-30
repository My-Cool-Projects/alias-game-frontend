import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';

import { useSession } from '../shared/session/session.ts';
import { buttonStyles } from '../shared/ui/button-styles.ts';
import { ButtonLink } from '../shared/ui/ButtonLink.tsx';
import { LanguageMenu } from '../shared/ui/LanguageMenu.tsx';
import { PATHS } from './paths.ts';

export function SiteHeader() {
  const { t } = useTranslation();
  const status = useSession((session) => session.status);
  return (
    <header className="flex flex-wrap items-center gap-2.5">
      <div className="flex-1">
        <Link
          to={PATHS.home}
          aria-label={t('brandHome')}
          className="wall-text relative z-2 inline-block -rotate-3 text-[2.6rem] leading-none text-sun"
        >
          {t('brand')}
        </Link>
      </div>
      {/* A player's language is a part of their account: see the profile page. */}
      {status === 'player' ? <PlayerNav /> : <LanguageMenu />}
      {status === 'guest' && (
        <ButtonLink to={PATHS.login} variant="light">
          {t('login')}
        </ButtonLink>
      )}
    </header>
  );
}

const PAGES = [
  { key: 'play', path: PATHS.home },
  { key: 'rules', path: PATHS.rules },
  { key: 'profile', path: PATHS.profile },
] as const;

function PlayerNav() {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('nav.label')} className="flex gap-2">
      {PAGES.map(({ key, path }) => (
        <NavLink
          key={key}
          to={path}
          // Every address begins with the one of the home page.
          end={path === PATHS.home}
          className={({ isActive }) =>
            buttonStyles({ variant: isActive ? 'light' : 'outline', size: 'sm' })
          }
        >
          {t(`nav.${key}`)}
        </NavLink>
      ))}
    </nav>
  );
}
