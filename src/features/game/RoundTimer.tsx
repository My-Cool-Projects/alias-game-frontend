import { useTranslation } from 'react-i18next';

import { TimerRing } from '../../shared/ui/TimerRing.tsx';
import type { Round } from './game-api.ts';
import { clock, useTimeLeft } from './use-time-left.ts';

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
  // The round ends when the server says so, a moment after 0:00.
  const left = Math.min(useTimeLeft(endsAt), roundMs);
  return <TimerRing label={clock(left)} left={left / roundMs} />;
}
