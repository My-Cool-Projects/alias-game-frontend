import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { NotFoundPage } from '../../app/NotFoundPage.tsx';
import { PageFrame } from '../../app/PageFrame.tsx';
import { SiteHeader } from '../../app/SiteHeader.tsx';
import { ApiError } from '../../shared/api/api-error.ts';
import { LoadState } from '../../shared/LoadState.tsx';
import { useProfile } from '../../shared/session/use-profile.ts';
import { Panel } from '../../shared/ui/Panel.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
import { useGame } from '../game/game-store.ts';
import { Game } from '../game/Game.tsx';
import { GameEnd } from '../game/GameEnd.tsx';
import { Lobby } from './Lobby.tsx';
import { roomQuery } from './room-queries.ts';
import { RoomInvitation } from './RoomInvitation.tsx';

const isMissing = (error: Error | null) =>
  error instanceof ApiError && (error.status === 404 || error.code === 'VALIDATION_FAILED');

/** `/room/:code`: the lobby or the running game for a player of the room, an invitation for anyone else. */
export function RoomPage() {
  const { t } = useTranslation();
  const code = useParams()['code']!.toUpperCase();
  const title = t('lobby.room.title', { code });
  useDocumentTitle(`${title}: Alias`);
  const room = useQuery(roomQuery(code));
  const profile = useProfile();
  const ended = useGame((state) => state.ended);

  if (isMissing(room.error)) {
    return (
      <PageFrame header={<SiteHeader />}>
        <NotFoundPage />
      </PageFrame>
    );
  }
  if (!room.data || !profile.data) {
    return (
      <PageFrame header={<SiteHeader />}>
        <div className="m-auto w-full max-w-116">
          <Panel title={title}>
            <LoadState
              error={room.error ?? profile.error}
              loading={t('lobby.room.loading')}
              retry={() => {
                void room.refetch();
                void profile.refetch();
              }}
            />
          </Panel>
        </div>
      </PageFrame>
    );
  }

  const myId = profile.data.id;
  if (room.data.players.some(({ userId }) => userId === myId)) {
    if (ended?.code === code) return <GameEnd ended={ended} room={room.data} myId={myId} />;
    const Screen = room.data.status === 'playing' ? Game : Lobby;
    return <Screen room={room.data} myId={myId} />;
  }
  return (
    <PageFrame header={<SiteHeader />}>
      <RoomInvitation room={room.data} />
    </PageFrame>
  );
}
