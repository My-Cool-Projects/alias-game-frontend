import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';

import { loginPath, type LoginNotice } from '../../app/paths.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { SubmitButton } from '../../shared/forms/SubmitButton.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { useApiForm } from '../../shared/forms/use-api-form.ts';
import { activate, resetPassword, type LinkKind, type NewPassword } from './auth-api.ts';
import { newPasswordSchema } from './auth-schemas.ts';
import { AuthScreen } from './AuthScreen.tsx';
import { isDeadLink } from './is-dead-link.ts';
import { LinkExpired } from './LinkExpired.tsx';

interface Purpose {
  kind: LinkKind;
  send: (body: NewPassword) => Promise<unknown>;
  notice: LoginNotice;
}

const PURPOSES = {
  activate: { kind: 'activation', send: activate, notice: 'activated' },
  reset: { kind: 'reset', send: resetPassword, notice: 'password-changed' },
} as const satisfies Record<string, Purpose>;

/** The page a link from an email opens to set a password: of a new account or a new one. */
function NewPasswordPage({ purpose }: { purpose: keyof typeof PURPOSES }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token');
  const { kind, send, notice } = PURPOSES[purpose];

  const { form, onSubmit, isPending, formError } = useApiForm({
    schema: newPasswordSchema,
    defaultValues: { password: '', passwordConfirmation: '' },
    send: (values) => send({ ...values, token: token ?? '' }),
    // `replace`: going back must not open a link that is used up.
    onSuccess: () => void navigate(loginPath(notice), { replace: true }),
  });
  const { errors } = form.formState;

  if (!token || isDeadLink(formError)) return <LinkExpired kind={kind} />;
  return (
    <AuthScreen headline={t(`auth.${purpose}.headline`)} title={t(`auth.${purpose}.title`)}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          {...form.register('password')}
          type="password"
          autoComplete="new-password"
          label={t('auth.newPassword')}
          hint={t('auth.passwordHint')}
          error={errors.password?.message}
        />
        <TextField
          {...form.register('passwordConfirmation')}
          type="password"
          autoComplete="new-password"
          label={t('auth.passwordAgain')}
          error={errors.passwordConfirmation?.message}
        />
        <FormError error={formError} />
        <SubmitButton isPending={isPending}>{t(`auth.${purpose}.submit`)}</SubmitButton>
      </form>
      <p>{t(`auth.${purpose}.note`)}</p>
    </AuthScreen>
  );
}

export const ActivatePage = () => <NewPasswordPage purpose="activate" />;
export const ResetPasswordPage = () => <NewPasswordPage purpose="reset" />;
