import { useTranslation } from 'react-i18next';

import { PATHS } from '../../app/paths.ts';
import { ButtonLink } from '../../shared/ui/ButtonLink.tsx';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
import { RoundExample } from './RoundExample.tsx';

const STEPS = ['teams', 'explain', 'score'] as const;

export function LandingPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('landing.title'));
  return (
    <>
      <div className="grid items-center gap-8 pt-3 pb-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:gap-10 md:pt-10 md:pb-14">
        <div className="flex min-w-0 flex-col items-start gap-7">
          <PaintedText>{t('landing.headline')}</PaintedText>
          <p className="max-w-128 text-[1.35rem] leading-snug">{t('landing.lead')}</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to={PATHS.register} size="lg">
              {t('createAccount')}
            </ButtonLink>
            <ButtonLink to={PATHS.rules} size="lg" variant="outline">
              {t('landing.rules')}
            </ButtonLink>
          </div>
        </div>
        <RoundExample />
      </div>

      <PaintedText as="h2" size="section" drips={false}>
        {t('landing.how.title')}
      </PaintedText>
      <div className="grid gap-4 md:grid-cols-3">
        {STEPS.map((step) => (
          <Panel key={step} title={t(`landing.how.${step}.title`)}>
            <p>{t(`landing.how.${step}.text`)}</p>
          </Panel>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
        <ButtonLink to={PATHS.register}>{t('createAccount')}</ButtonLink>
        <TextLink to={PATHS.rules}>{t('landing.allRules')}</TextLink>
        <TextLink to={PATHS.privacy}>{t('privacy.link')}</TextLink>
      </div>
    </>
  );
}
