import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { PageFrame } from '../../app/PageFrame.tsx';
import { ChatForm, type ChatRole } from '../chat/ChatForm.tsx';
import { useChat } from '../chat/chat-store.ts';
import { ChatLog } from '../chat/ChatLog.tsx';
import type { Room } from '../lobby/rooms-api.ts';
import { useGame } from './game-store.ts';
import { ExplainerAway } from './ExplainerAway.tsx';
import { GamePause, PauseHeader } from './GamePause.tsx';
import { GuessedWords } from './GuessedWords.tsx';
import { RoundReady } from './RoundReady.tsx';
import { RoundSummary, SummaryHeader } from './RoundSummary.tsx';
import { RoundTimer } from './RoundTimer.tsx';
import { TeamScores } from './TeamScores.tsx';
import { WordToExplain } from './WordToExplain.tsx';

/** The room while its game runs. */
export function Game({ room, myId }: { room: Room; myId: string }) {
  const { t } = useTranslation();
  const { game, word, guessed, summary } = useGame();
  // Also of those who left the room.
  const names = useChat((state) => state.names);
  const titleId = useId();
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
    (round && names[round.explainerId]) ??
    t('chat.unknownAuthor');
  const isExplaining = isMine && !isPaused && round.status === 'active';

  const roleInRound: ChatRole = isMine ? 'hint' : isMyTurn ? 'answer' : 'reader';
  const role = !isPaused && round?.status === 'active' ? roleInRound : 'message';

  const guessedNow = guessed.filter(({ number }) => number === round?.number);
  const roundTitle = round ? t('game.round', { number: round.number }) : t('game.title');

  const afterSummary = () => {
    if (isPaused) return t('game.pauseText');
    // The next round comes a moment after the summary.
    if (!round || round.number === summary?.number) return '';
    return isMine
      ? t('game.nextYou')
      : t('game.nextTurn', { number: round.teamNo, nickname: explainer });
  };

  const header =
    isPaused && !summary ? (
      <PauseHeader game={game} room={room} />
    ) : (
      <>
        <TeamScores game={game} myId={myId} explainer={explainer} />
        {summary ? (
          <SummaryHeader summary={summary} />
        ) : (
          <header className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 id={titleId} className="text-[1.2rem] leading-tight font-extrabold">
                {guessedNow.length > 0 ? t('game.guessed') : roundTitle}
              </h1>
              {guessedNow.length > 0 ? (
                <GuessedWords words={guessedNow} labelledBy={titleId} />
              ) : (
                <>
                  {round?.status === 'active' && !isMine && (
                    <p className="wrap-anywhere">{t('game.explains', { nickname: explainer })}</p>
                  )}
                  <p>{t('game.target', { score: room.targetScore })}</p>
                </>
              )}
            </div>
            {round && <RoundTimer round={round} roundMs={room.roundSeconds * 1000} />}
          </header>
        )}
      </>
    );

  return (
    <PageFrame header={header}>
      {/* Always there, to be announced. */}
      <div aria-live="polite" className="relative z-2 empty:hidden">
        {isPaused && <span className="sr-only">{t('game.pause')}</span>}
        {!isPaused && !isMine && round?.explainerAwayUntil != null && (
          <ExplainerAway nickname={explainer} until={round.explainerAwayUntil} />
        )}
      </div>
      {summary ? (
        <RoundSummary
          summary={summary}
          teams={game.teams}
          rules={room.rules}
          next={afterSummary()}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          {isPaused && <GamePause game={game} room={room} />}
          {!isPaused && round?.status === 'ready' && (
            <RoundReady
              key={round.number}
              room={room}
              explainer={explainer}
              isMine={isMine}
              isMyTurn={isMyTurn}
            />
          )}
          {isExplaining && word?.number === round.number && (
            <WordToExplain
              word={word}
              skipsLeft={room.rules.skipLimit - round.skipsUsed}
              skipPenalty={room.rules.skipPenalty}
            />
          )}
        </div>
      )}
      {!summary && (
        <ChatLog
          code={room.code}
          guessPoints={room.rules.guessPoints}
          height={isExplaining ? 'max-h-[30dvh]' : 'max-h-[40dvh]'}
        />
      )}
      {/* Hidden only, so that what is written stays. */}
      <div hidden={summary !== null}>
        <ChatForm code={room.code} role={role} />
      </div>
    </PageFrame>
  );
}
