import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { SubmitButton } from '../../shared/forms/SubmitButton.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { useApiForm } from '../../shared/forms/use-api-form.ts';
import { changePassword } from '../auth/auth-api.ts';
import { changePasswordSchema } from '../auth/auth-schemas.ts';

/** The player stays signed in: the server keeps the session. */
export function ChangePasswordForm({ email }: { email: string | undefined }) {
  const { t } = useTranslation();
  const [isDone, setDone] = useState(false);
  const { form, onSubmit, isPending, formError } = useApiForm({
    schema: changePasswordSchema,
    defaultValues: { currentPassword: '', password: '', passwordConfirmation: '' },
    send: changePassword,
    onSuccess: () => setDone(true),
    clearOnSuccess: true,
    fieldOfCode: { INVALID_CURRENT_PASSWORD: 'currentPassword' },
  });
  const { errors } = form.formState;

  return (
    <form
      onSubmit={onSubmit}
      onChange={() => setDone(false)}
      noValidate
      className="flex flex-col gap-4"
    >
      {/* Tells password managers whose password it is. */}
      <input type="text" autoComplete="username" value={email ?? ''} readOnly hidden />
      <TextField
        {...form.register('currentPassword')}
        type="password"
        autoComplete="current-password"
        label={t('profile.security.currentPassword')}
        error={errors.currentPassword?.message}
      />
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
      <SubmitButton isPending={isPending}>{t('profile.security.changePassword')}</SubmitButton>
      <output className="text-center font-bold text-chalk empty:hidden">
        {isDone && t('profile.security.passwordChanged')}
      </output>
    </form>
  );
}
