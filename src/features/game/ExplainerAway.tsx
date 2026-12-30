import { useTranslation } from 'react-i18next';

import { Notice } from '../../shared/ui/Notice.tsx';
import { clock, useTimeLeft } from './use-time-left.ts';

/** The round goes on without its explainer for a while. */
export function ExplainerAway({ nickname, until }: { nickname: string; until: number }) {
  const { t } = useTranslation();
  const left = clock(useTimeLeft(until));
  return (
    <Notice tone="warning">
      {t('game.explainerAway', { nickname })} {/* Read aloud, it would be so at every second. */}
      <span aria-hidden>{left}</span>
    </Notice>
  );
}
