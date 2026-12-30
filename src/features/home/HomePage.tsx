import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { PATHS, roomPath } from '../../app/paths.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { useProfile } from '../../shared/session/use-profile.ts';
import { useConnection } from '../../shared/socket/connection.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { ButtonLink } from '../../shared/ui/ButtonLink.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { WallScreen } from '../../shared/ui/WallScreen.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
import { logout } from '../auth/auth-api.ts';
import { JoinRoomForm } from '../lobby/JoinRoomForm.tsx';
import { myRoomQuery } from '../lobby/room-queries.ts';
import { languageName, useThemeTitle } from '../lobby/use-room-text.ts';

/** The start page of a signed-in player: back to the room, into another one, or a new one. */
export function HomePage() {
  const { t } = useTranslation();
  useDocumentTitle(t('home.title'));
  const themeTitle = useThemeTitle();
  const { data: room } = useQuery(myRoomQuery);
  const isMaintenance = useConnection((state) => state.isMaintenance);

  return (
    <WallScreen
      headline={t(isMaintenance ? 'home.break' : 'home.headline')}
      words={isMaintenance ? 'night' : 'day'}
    >
      {room && (
        <Panel title={t('home.myRoom', { code: room.code })}>
          <p className="wrap-anywhere">
            {t('lobby.summary', {
              language: languageName(room.language),
              theme: themeTitle(room.theme),
              count: room.players.length,
            })}
          </p>
          <ButtonLink to={roomPath(room.code)}>{t('home.back')}</ButtonLink>
        </Panel>
      )}
      <Panel title={t('home.joinTitle')}>
        <JoinRoomForm />
      </Panel>
      <Panel title={t('home.createTitle')}>
        <p>{t(isMaintenance ? 'home.createLater' : 'home.createText')}</p>
        {isMaintenance ? (
          <button
            type="button"
            disabled
            className={`${buttonStyles({ variant: 'outline' })} cursor-not-allowed opacity-60`}
          >
            {t('home.create')}
          </button>
        ) : (
          <ButtonLink to={PATHS.createRoom} variant="accent">
            {t('home.create')}
          </ButtonLink>
        )}
      </Panel>
      <Account />
    </WallScreen>
  );
}

/** Who is signed in, until the profile page exists. */
function Account() {
  const { t } = useTranslation();
  const profile = useProfile();
  const signOut = useMutation({ mutationFn: logout });
  return (
    <div className="flex flex-wrap items-center gap-x-5 px-6">
      <p className="relative z-2 font-bold wrap-anywhere">
        {profile.data?.nickname ?? t('home.account')}
      </p>
      <TextLink to={PATHS.rules}>{t('landing.rules')}</TextLink>
      <button
        type="button"
        aria-disabled={signOut.isPending}
        onClick={() => {
          if (!signOut.isPending) signOut.mutate();
        }}
        className="relative z-2 py-2.5 font-bold text-sun underline aria-disabled:opacity-60"
      >
        {t('home.logout')}
      </button>
      <FormError error={signOut.error ?? profile.error} />
    </div>
  );
}
