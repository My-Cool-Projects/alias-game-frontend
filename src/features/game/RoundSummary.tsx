import { useTranslation } from 'react-i18next';

import { TimerRing } from '../../shared/ui/TimerRing.tsx';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { useChat } from '../chat/chat-store.ts';
import type { Room } from '../lobby/rooms-api.ts';
import type { RoundSummary as Summary, TeamScore } from './game-api.ts';
import { closeSummary } from './game-store.ts';
import { explainPoints, signed } from './round-points.ts';

export function SummaryHeader({ summary }: { summary: Summary }) {
  const { t } = useTranslation();
  const nickname = useChat(({ names }) => names[summary.explainerId]) ?? t('chat.unknownAuthor');
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[1.2rem] leading-tight font-extrabold">
          {t('game.roundOver', { number: summary.number })}
        </h1>
        <p className="wrap-anywhere">
          {t(summary.reason === 'timeUp' ? 'game.explained' : 'game.explainerGone', { nickname })}
        </p>
      </div>
      <TimerRing label="0:00" left={0} />
    </header>
  );
}

const WORD_STYLES = {
  guessed: 'text-sun',
  skipped: 'text-chalk line-through decoration-pink decoration-[0.09em]',
  expired: 'text-chalk',
};

interface RoundSummaryProps {
  summary: Summary;
  /** The score after the round. */
  teams: TeamScore[];
  rules: Room['rules'];
  /** What comes after it. */
  next: string;
}

/** What a round brought, word by word. It stays until the player goes on or the next round runs. */
export function RoundSummary({ summary, teams, rules, next }: RoundSummaryProps) {
  const { t } = useTranslation();
  const { teamNo, points, words } = summary;
  const after = teams.find((team) => team.teamNo === teamNo)?.score ?? points;
  const changes = explainPoints(summary, after, rules);
  return (
    <div className="grid flex-1 items-center gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] lg:gap-10">
      <div className="@container min-w-0">
        <PaintedText as="p" fit>
          {t('game.points', { count: Math.abs(points), points: signed(points) })}
        </PaintedText>
        <p className="mt-4">
          {t('game.scoreChange', { number: teamNo, before: after - points, after })}
        </p>
      </div>
      <Panel title={t('game.words')}>
        {words.length === 0 && <p>{t('game.noWordsShown')}</p>}
        <ul
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Safari scrolls it by the keyboard only so.
          tabIndex={0}
          aria-label={t('game.words')}
          className="flex max-h-[45dvh] flex-col gap-2 overflow-y-auto"
        >
          {words.map(({ text, result }, index) => (
            <li key={index} className="flex items-center justify-between gap-4 text-chalk">
              <span
                className={`wall-text min-w-0 text-[1.7rem] leading-tight wrap-anywhere md:text-[2.1rem] ${WORD_STYLES[result]}`}
              >
                {text}
              </span>
              <span className="flex-none font-bold">
                {t(`game.results.${result}`)}
                {changes && result !== 'expired' && `, ${signed(changes.words[index]!)}`}
              </span>
            </li>
          ))}
          {changes !== null && changes.bonus > 0 && (
            <li className="flex justify-between gap-4 font-bold text-sun">
              <span>{t('game.streakBonus')}</span>
              <span>{signed(changes.bonus)}</span>
            </li>
          )}
        </ul>
        <p className="wrap-anywhere">{next}</p>
        <button type="button" onClick={closeSummary} className={buttonStyles()}>
          {t('game.continue')}
        </button>
      </Panel>
    </div>
  );
}
