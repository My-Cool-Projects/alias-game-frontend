import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';

import { isLoginNotice, NOTICE_PARAM, PATHS, roomPath } from '../../app/paths.ts';
import { ApiError } from '../../shared/api/api-error.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { SubmitButton } from '../../shared/forms/SubmitButton.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { useApiForm } from '../../shared/forms/use-api-form.ts';
import { takeInvitation } from '../../shared/session/invitation.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { Notice } from '../../shared/ui/Notice.tsx';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { login, requestLink } from './auth-api.ts';
import { loginSchema } from './auth-schemas.ts';
import { AuthScreen } from './AuthScreen.tsx';
import { CheckMail } from './CheckMail.tsx';

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const notice = params.get(NOTICE_PARAM);

  const { form, onSubmit, isPending, formError } = useApiForm({
    schema: loginSchema,
    defaultValues: { email: '', password: '' },
    send: login,
    onSuccess: () => {
      const invitedTo = takeInvitation();
      void navigate(invitedTo ? roomPath(invitedTo) : PATHS.home, { replace: true });
    },
  });
  const { errors } = form.formState;

  const resend = useMutation({ mutationFn: requestLink.activation });
  const isNotActivated =
    formError instanceof ApiError && formError.code === 'ACCOUNT_NOT_ACTIVATED';

  if (resend.isSuccess) return <CheckMail email={resend.variables} kind="activation" />;
  return (
    <AuthScreen headline={t('auth.login.headline')} title={t('auth.login.title')}>
      {isLoginNotice(notice) && !formError && <Notice>{t(`auth.login.notices.${notice}`)}</Notice>}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          {...form.register('email')}
          type="email"
          autoComplete="username"
          label={t('auth.email')}
          error={errors.email?.message}
        />
        <TextField
          {...form.register('password')}
          type="password"
          autoComplete="current-password"
          label={t('auth.password')}
          error={errors.password?.message}
        />
        <div>
          <TextLink to={PATHS.forgot}>{t('auth.login.forgot')}</TextLink>
        </div>
        <FormError error={resend.error ?? formError} />
        {isNotActivated && (
          <button
            type="button"
            aria-disabled={resend.isPending}
            onClick={() => {
              if (!resend.isPending) resend.mutate(form.getValues('email').trim());
            }}
            className={`${buttonStyles({ variant: 'outline' })} aria-disabled:opacity-60`}
          >
            {t('auth.login.resendActivation')}
          </button>
        )}
        <SubmitButton isPending={isPending}>{t('login')}</SubmitButton>
      </form>
      <p>
        {t('auth.login.isNew')} <TextLink to={PATHS.register}>{t('createAccount')}</TextLink>
      </p>
    </AuthScreen>
  );
}
