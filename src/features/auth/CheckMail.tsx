import { useMutation } from '@tanstack/react-query';
import { Trans, useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { requestLink, type LinkKind } from './auth-api.ts';
import { AuthScreen } from './AuthScreen.tsx';

/** Shown in place of a form after the server has sent a link. */
export function CheckMail({ email, kind }: { email: string; kind: LinkKind }) {
  const { t } = useTranslation();
  const resend = useMutation({ mutationFn: () => requestLink[kind](email) });
  return (
    <AuthScreen
      headline={t('auth.checkMail.headline')}
      title={t('auth.checkMail.title')}
      words="night"
    >
      <p>
        <Trans
          i18nKey={`auth.checkMail.${kind}`}
          values={{ email }}
          components={{ b: <b className="wrap-anywhere text-chalk" /> }}
        />
      </p>
      <p>{t('auth.checkMail.noMail')}</p>
      <FormError error={resend.error} />
      <button
        type="button"
        aria-disabled={resend.isPending}
        onClick={() => {
          if (!resend.isPending) resend.mutate();
        }}
        className={`${buttonStyles({ variant: 'outline' })} w-full aria-disabled:opacity-60`}
      >
        {t('auth.checkMail.resend')}
      </button>
      <output className="block empty:hidden">
        {resend.isSuccess && t('auth.checkMail.resent')}
      </output>
    </AuthScreen>
  );
}
