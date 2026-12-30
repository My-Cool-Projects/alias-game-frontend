import { useTranslation } from 'react-i18next';

import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { TimerRing } from '../../shared/ui/TimerRing.tsx';
import { WallMessage } from '../../shared/ui/WallMessage.tsx';

/** A still picture of a round: nothing here is live. */
export function RoundExample() {
  const { t } = useTranslation();
  return (
    <section aria-label={t('landing.example.label')} className="flex min-w-0 flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <div className="@container min-w-0 flex-1">
          <p className="font-bold">{t('landing.example.caption')}</p>
          <PaintedText as="p" size="word" fit>
            {t('landing.example.word')}
          </PaintedText>
        </div>
        <TimerRing label="0:42" left={0.7} />
      </div>
      <ul className="flex flex-col gap-1.5">
        <WallMessage index={0} tone="hint" author="Marta" text={t('landing.example.firstHint')} />
        <WallMessage index={1} author="Kit_42" text={t('landing.example.wrongAnswer')} />
        <WallMessage index={2} tone="hint" author="Marta" text={t('landing.example.secondHint')} />
        <WallMessage
          index={3}
          tone="guessed"
          author="Lyonya"
          text={`${t('landing.example.rightAnswer')} +1`}
        />
      </ul>
    </section>
  );
}
