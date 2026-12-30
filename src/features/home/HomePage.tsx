import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { PATHS, roomPath } from '../../app/paths.ts';
import { useConnection } from '../../shared/socket/connection.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { ButtonLink } from '../../shared/ui/ButtonLink.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { WallScreen } from '../../shared/ui/WallScreen.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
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
    </WallScreen>
  );
}
