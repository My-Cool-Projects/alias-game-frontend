import { useTranslation } from 'react-i18next';

import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { TimerRing } from '../../shared/ui/TimerRing.tsx';
import { useChat } from '../chat/chat-store.ts';
import type { Room } from '../lobby/rooms-api.ts';
import type { GameState } from './game-api.ts';
import { LeaveGame } from './LeaveGame.tsx';
import { TeamPlates } from './TeamScores.tsx';
import { clock, useTimeLeft } from './use-time-left.ts';

/** A team with fewer players online stops the game. */
const TEAM_MIN_ONLINE = 2;

interface PauseProps {
  game: GameState;
  room: Room;
}

/** Who of each team is connected: the game knows its players, the room who is online. */
function presenceOf({ game, room }: PauseProps) {
  const online = new Set(
    room.players.filter((player) => player.online !== false).map(({ userId }) => userId),
  );
  return game.teams.map(({ teamNo }) => {
    const players = game.players.filter((player) => player.teamNo === teamNo);
    const away = players.filter(({ userId, left }) => left || !online.has(userId));
    const count = players.length - away.length;
    return { teamNo, count, all: players.length, away, isShort: count < TEAM_MIN_ONLINE };
  });
}

export function PauseHeader({ game, room }: PauseProps) {
  const { t } = useTranslation();
  const teams = presenceOf({ game, room });
  const { round, pausedUntil } = game;
  return (
    <>
      <TeamPlates
        teams={game.teams}
        noteOf={(teamNo) => {
          const { count = 0, all = 0 } = teams.find((team) => team.teamNo === teamNo) ?? {};
          return count === all ? t('game.allOnline') : t('game.someOnline', { online: count, all });
        }}
      />
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[1.2rem] leading-tight font-extrabold">
            {round ? t('game.roundPaused', { number: round.number }) : t('game.pause')}
          </h1>
          {round?.remainingMs != null && (
            <p>{t('game.roundLeft', { time: clock(round.remainingMs) })}</p>
          )}
        </div>
        {pausedUntil !== null && <PauseTimer until={pausedUntil} />}
      </header>
    </>
  );
}

function PauseTimer({ until }: { until: number }) {
  const { t } = useTranslation();
  return (
    <div role="timer" aria-label={t('game.pauseLeft')}>
      <TimerRing label={clock(useTimeLeft(until))} left="still" />
    </div>
  );
}

/** Too few players are online: whom the game waits for, and what happens without them. */
export function GamePause({ game, room }: PauseProps) {
  const { t } = useTranslation();
  const names = useChat((state) => state.names);
  const short = presenceOf({ game, room }).filter(({ isShort }) => isShort);
  const awaited = short
    .flatMap(({ away }) => away)
    .map(({ userId }) => names[userId] ?? t('chat.unknownAuthor'));
  const [first, second] = short;
  const reason = () => {
    if (second) return t('game.teamsShort');
    // None is short for a moment, until the game goes on.
    return first ? t('game.teamShort', { number: first.teamNo }) : t('game.pause');
  };
  return (
    <>
      <PaintedText as="p">{t('game.pause')}</PaintedText>
      <div className="w-full max-w-136">
        <Panel title={reason()}>
          {awaited.length > 0 && (
            <p className="wrap-anywhere">{t('game.waitFor', { players: awaited.join(', ') })}</p>
          )}
          <p>{t('game.pauseText')}</p>
          <p>{t('game.pauseEnd')}</p>
          <div className="flex flex-col items-center gap-2.5">
            <LeaveGame code={room.code} />
          </div>
        </Panel>
      </div>
    </>
  );
}
