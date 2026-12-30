import { useTranslation } from 'react-i18next';

import { PATHS } from '../../app/paths.ts';
import { useSession } from '../../shared/session/session.ts';
import { ButtonLink } from '../../shared/ui/ButtonLink.tsx';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';

type ListSection = 'teams' | 'turn' | 'offline' | 'forbidden' | 'answers' | 'win';

function RuleList({ section }: { section: ListSection }) {
  const { t } = useTranslation();
  return (
    <Panel title={t(`rules.${section}.title`)}>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {t(`rules.${section}.items`, { returnObjects: true }).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </Panel>
  );
}

const POINTS = [
  { key: 'guessed', value: '+1', color: 'text-sun' },
  { key: 'series', value: '+1', color: 'text-sun' },
  { key: 'skipped', value: '−1', color: 'text-pink' },
] as const;

function Points() {
  const { t } = useTranslation();
  return (
    <Panel title={t('rules.score.title')}>
      <ul className="flex flex-col gap-2.5">
        {POINTS.map(({ key, value, color }) => (
          <li key={key} className="flex items-center gap-4 text-chalk">
            <span className={`wall-text w-13 flex-none text-[2.6rem] leading-none ${color}`}>
              {value}
            </span>
            <span>{t(`rules.score.${key}`)}</span>
          </li>
        ))}
      </ul>
      <p>{t('rules.score.note')}</p>
    </Panel>
  );
}

/** Describes what the server does now; the approved rules are in the backend repository. */
export function RulesPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('rules.title'));
  const isPlayer = useSession(({ status }) => status === 'player');
  return (
    <>
      <div className="flex flex-col gap-7 pb-3">
        <PaintedText>{t('rules.headline')}</PaintedText>
        <p className="max-w-176 text-xl leading-snug">{t('rules.lead')}</p>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <RuleList section="teams" />
          <RuleList section="turn" />
          <RuleList section="offline" />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Points />
          <RuleList section="forbidden" />
          <RuleList section="answers" />
          <RuleList section="win" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
        {!isPlayer && <ButtonLink to={PATHS.register}>{t('createAccount')}</ButtonLink>}
        <TextLink to={PATHS.home}>{t('toHome')}</TextLink>
      </div>
    </>
  );
}
