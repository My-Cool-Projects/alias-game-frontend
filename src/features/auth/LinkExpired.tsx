import { useTranslation } from 'react-i18next';

import type { LinkKind } from './auth-api.ts';
import { EmailLinkForm } from './EmailLinkForm.tsx';

export function LinkExpired({ kind }: { kind: LinkKind }) {
  const { t } = useTranslation();
  return (
    <EmailLinkForm
      kind={kind}
      headline={t('auth.linkExpired.headline')}
      title={t('auth.linkExpired.title')}
      text={t('auth.linkExpired.text')}
      submit={t('auth.linkExpired.submit')}
    />
  );
}
