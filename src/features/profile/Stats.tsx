import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { LoadState } from '../../shared/LoadState.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { statsQuery } from './stats-query.ts';

const RESULT_COLORS = { wins: 'bg-sun', draws: 'bg-line', losses: 'bg-berry' };
const RESULTS = ['wins', 'draws', 'losses'] as const;
const WORDS = ['wordsGuessed', 'wordsExplained', 'wordsSkipped'] as const;

interface Figure {
  label: string;
  value: number;
}

function Figures({ figures }: { figures: Figure[] }) {
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4">
      {figures.map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse">
          <dt>{label}</dt>
          <dd className="wall-text text-[3.2rem] leading-none text-sun">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Stats() {
  const { t } = useTranslation();
  const { data: stats, error, refetch } = useQuery(statsQuery);

  if (!stats) {
    return (
      <Panel title={t('profile.stats')}>
        <LoadState error={error} loading={t('profile.loading')} retry={() => void refetch()} />
      </Panel>
    );
  }
  if (stats.games === 0) {
    return (
      <Panel title={t('profile.noGames')}>
        <p>{t('profile.noGamesText')}</p>
      </Panel>
    );
  }
  return (
    <>
      <Panel title={t('profile.games', { count: stats.games })}>
        {/* The figures below tell the same. */}
        <div aria-hidden className="flex h-4 gap-1">
          {RESULTS.filter((result) => stats[result] > 0).map((result) => (
            <span
              key={result}
              className={`min-w-4 basis-0 rounded-full ${RESULT_COLORS[result]}`}
              style={{ flexGrow: stats[result] }}
            />
          ))}
        </div>
        <Figures
          figures={RESULTS.map((result) => ({
            label: t(`profile.${result}`, { count: stats[result] }),
            value: stats[result],
          }))}
        />
      </Panel>
      <Panel title={t('profile.words')}>
        <Figures
          figures={WORDS.map((kind) => ({ label: t(`profile.${kind}`), value: stats[kind] }))}
        />
      </Panel>
    </>
  );
}
