import { useTranslation } from 'react-i18next';

import { buttonStyles } from '../ui/button-styles.ts';
import { Notice } from '../ui/Notice.tsx';
import { useConnection } from './connection.ts';

/** What the player must know about the server. The region is always there, to be announced. */
export function ConnectionNotice() {
  const { t } = useTranslation();
  const { status, isMaintenance } = useConnection();
  return (
    <div aria-live="polite" className="relative z-2 flex flex-col gap-2.5 empty:hidden">
      {status === 'lost' && <Notice tone="warning">{t('connection.lost')}</Notice>}
      {status === 'outdated' && (
        <>
          <Notice tone="warning">{t('connection.outdated')}</Notice>
          <button
            type="button"
            onClick={() => location.reload()}
            className={`${buttonStyles({ variant: 'light' })} self-start`}
          >
            {t('error.reload')}
          </button>
        </>
      )}
      {isMaintenance && <Notice tone="warning">{t('connection.maintenance')}</Notice>}
    </div>
  );
}
