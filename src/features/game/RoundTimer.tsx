import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { TimerRing } from '../../shared/ui/TimerRing.tsx';
import type { Round } from './game-api.ts';
import { useGame } from './game-store.ts';

const TICK_MS = 200;

const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

/** The time that is left of a round: running, stopped by a pause, or the whole of it before. */
export function RoundTimer({ round, roundMs }: { round: Round; roundMs: number }) {
  const { t } = useTranslation();
  return (
    <div role="timer" aria-label={t('game.timeLeft')}>
      {round.status === 'active' && round.endsAt !== null ? (
        <RunningTimer endsAt={round.endsAt} roundMs={roundMs} />
      ) : (
        <TimerRing label={clock(round.remainingMs ?? roundMs)} left="still" />
      )}
    </div>
  );
}

function RunningTimer({ endsAt, roundMs }: { endsAt: number; roundMs: number }) {
  const offset = useGame(({ clockOffset }) => clockOffset ?? 0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  // The round ends when the server says so, a moment after 0:00.
  const left = Math.min(Math.max(endsAt - (now + offset), 0), roundMs);
  return <TimerRing label={clock(left)} left={left / roundMs} />;
}
