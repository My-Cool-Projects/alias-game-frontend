import { useTranslation } from 'react-i18next';

import { PATHS } from '../../app/paths.ts';
import { Notice } from '../../shared/ui/Notice.tsx';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { TitledList } from '../../shared/ui/TitledList.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
import { operator } from './operator.ts';

const COLUMNS = [
  ['collected', 'purpose', 'sharing', 'children'],
  ['retention', 'browser', 'rights', 'security', 'changes'],
] as const;

/**
 * Describes what the backend stores and for how long: a change there (a new field, analytics, how
 * long data is kept) changes the texts here, in every language, and their date.
 */
export function PrivacyPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('privacy.title'));
  const { name, email } = operator;
  return (
    <>
      <div className="flex flex-col gap-7 pb-3">
        <PaintedText>{t('privacy.headline')}</PaintedText>
        <div className="flex max-w-176 flex-col gap-3">
          <p className="text-xl leading-snug">{t('privacy.lead')}</p>
          <p>{t('privacy.updated')}</p>
          {!(name && email) && <Notice tone="warning">{t('privacy.draft')}</Notice>}
        </div>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        {COLUMNS.map((sections) => (
          <div key={sections[0]} className="flex min-w-0 flex-col gap-4">
            {sections.map((section) => (
              <TitledList
                key={section}
                title={t(`privacy.${section}.title`)}
                items={t(`privacy.${section}.items`, { returnObjects: true })}
              />
            ))}
          </div>
        ))}
      </div>
      {name && email && (
        <Panel title={t('privacy.contact.title')}>
          <p>{t('privacy.contact.text', { name })}</p>
          <p>
            <a href={`mailto:${email}`} className="font-bold wrap-anywhere text-sun underline">
              {email}
            </a>
          </p>
        </Panel>
      )}
      <div className="py-3">
        <TextLink to={PATHS.home}>{t('toHome')}</TextLink>
      </div>
    </>
  );
}
