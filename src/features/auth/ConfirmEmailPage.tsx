import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { PATHS } from '../../app/paths.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { ButtonLink } from '../../shared/ui/ButtonLink.tsx';
import { confirmEmail } from './auth-api.ts';
import { AuthScreen } from './AuthScreen.tsx';
import { isDeadLink } from './is-dead-link.ts';

export function ConfirmEmailPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const token = params.get('token');

  // The link works once, so it must be sent once. A query, unlike an effect with a mutation, is
  // shared by the two mounts of StrictMode; `retry: false`, as a lost answer may be a success.
  const { isSuccess, isPending, error } = useQuery({
    queryKey: ['confirm-email', token],
    queryFn: () => confirmEmail(token ?? ''),
    enabled: token !== null,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnReconnect: false,
  });

  const toHome = <ButtonLink to={PATHS.home}>{t('auth.confirmEmail.continue')}</ButtonLink>;

  if (!token || isDeadLink(error)) {
    return (
      <AuthScreen
        headline={t('auth.linkExpired.headline')}
        title={t('auth.linkExpired.title')}
        words="night"
      >
        <p>{t('auth.confirmEmail.expired')}</p>
        {toHome}
      </AuthScreen>
    );
  }
  if (isSuccess) {
    return (
      <AuthScreen
        headline={t('auth.confirmEmail.headline')}
        title={t('auth.confirmEmail.title')}
        words="night"
      >
        <p>{t('auth.confirmEmail.text')}</p>
        {toHome}
      </AuthScreen>
    );
  }
  return (
    <AuthScreen
      headline={t('auth.confirmEmail.pendingHeadline')}
      title={t('auth.confirmEmail.pendingTitle')}
      words="night"
    >
      {isPending && <output className="block">{t('auth.confirmEmail.pendingText')}</output>}
      <FormError error={error} />
      {error && toHome}
    </AuthScreen>
  );
}
