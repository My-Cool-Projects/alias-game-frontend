import { useTranslation } from 'react-i18next';

import { EmailLinkForm } from './EmailLinkForm.tsx';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  return (
    <EmailLinkForm
      kind="reset"
      headline={t('auth.forgot.headline')}
      title={t('auth.forgot.title')}
      text={t('auth.forgot.text')}
      submit={t('auth.forgot.submit')}
    />
  );
}
