import { useTranslation } from 'react-i18next';

import { buttonStyles } from '../shared/ui/button-styles.ts';
import { Wall } from '../shared/ui/Wall.tsx';
import { useDocumentTitle } from '../shared/use-document-title.ts';
import { MessagePage } from './MessagePage.tsx';

/** Shown in place of the whole layout when a page throws. React Router logs the error itself. */
export function ErrorPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('error.title'));
  return (
    <Wall>
      <main className="flex flex-1 flex-col">
        <MessagePage headline={t('error.headline')} text={t('error.text')}>
          <button type="button" className={buttonStyles()} onClick={() => location.reload()}>
            {t('error.reload')}
          </button>
        </MessagePage>
      </main>
    </Wall>
  );
}
