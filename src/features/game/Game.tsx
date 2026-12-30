import { useTranslation } from 'react-i18next';

import { PageFrame } from '../../app/PageFrame.tsx';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { ChatForm } from '../chat/ChatForm.tsx';
import { ChatLog } from '../chat/ChatLog.tsx';
import type { Room } from '../lobby/rooms-api.ts';
import { useGame } from './game-store.ts';
import { LeaveGame } from './LeaveGame.tsx';
import { RoundReady } from './RoundReady.tsx';
import { RoundTimer } from './RoundTimer.tsx';
import { TeamScores } from './TeamScores.tsx';

/** The room while its game runs. */
export function Game({ room, myId }: { room: Room; myId: string }) {
  const { t } = useTranslation();
  const game = useGame((store) => store.game);
  // Only the socket tells about the game: after a reload it comes a moment later than the room.
  if (game?.code !== room.code) {
    return (
      <PageFrame header={null}>
        <h1 aria-live="polite" className="m-auto text-[1.35rem] font-extrabold">
          {t('game.loading')}
        </h1>
      </PageFrame>
    );
  }

  const { round } = game;
  const isPaused = game.status === 'paused';
  const isMine = round?.explainerId === myId;
  const isMyTurn = game.players.some(
    ({ userId, teamNo }) => userId === myId && teamNo === round?.teamNo,
  );
  const explainer =
    room.players.find(({ userId }) => userId === round?.explainerId)?.nickname ??
    t('chat.unknownAuthor');

  const header = (
    <>
      <TeamScores game={game} myId={myId} explainer={explainer} />
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[1.2rem] leading-tight font-extrabold">
            {round ? t('game.round', { number: round.number }) : t('game.title')}
          </h1>
          {round?.status === 'active' && !isMine && (
            <p className="wrap-anywhere">{t('game.explains', { nickname: explainer })}</p>
          )}
          <p>{t('game.target', { score: room.targetScore })}</p>
        </div>
        {round && <RoundTimer round={round} roundMs={room.roundSeconds * 1000} />}
      </header>
    </>
  );

  return (
    <PageFrame header={header}>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        {isPaused && (
          <>
            <PaintedText as="p">{t('game.pause')}</PaintedText>
            <p>{t('game.pauseText')}</p>
            <LeaveGame code={room.code} />
          </>
        )}
        {!isPaused && round?.status === 'ready' && (
          <RoundReady
            key={round.number}
            room={room}
            explainer={explainer}
            isMine={isMine}
            isMyTurn={isMyTurn}
          />
        )}
      </div>
      <ChatLog code={room.code} height="max-h-[40dvh]" />
      <ChatForm code={room.code} />
    </PageFrame>
  );
}
