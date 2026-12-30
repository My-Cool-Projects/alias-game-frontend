import { useTranslation } from 'react-i18next';

import { ButtonLink } from '../shared/ui/ButtonLink.tsx';
import { useDocumentTitle } from '../shared/use-document-title.ts';
import { MessagePage } from './MessagePage.tsx';
import { PATHS } from './paths.ts';

export function NotFoundPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('notFound.title'));
  return (
    <MessagePage headline={t('notFound.headline')} text={t('notFound.text')}>
      <ButtonLink to={PATHS.home}>{t('toHome')}</ButtonLink>
    </MessagePage>
  );
}
