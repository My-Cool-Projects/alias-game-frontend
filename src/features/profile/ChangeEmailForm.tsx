import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { SubmitButton } from '../../shared/forms/SubmitButton.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { useApiForm } from '../../shared/forms/use-api-form.ts';
import { requestEmailChange } from '../auth/auth-api.ts';
import { changeEmailSchema } from '../auth/auth-schemas.ts';

/** Asks for a link to the new address. The email changes when it is opened: see ConfirmEmailPage. */
export function ChangeEmailForm() {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { form, onSubmit, isPending, formError } = useApiForm({
    schema: changeEmailSchema,
    defaultValues: { email: '', currentPassword: '' },
    send: requestEmailChange,
    onSuccess: ({ email }) => setSentTo(email),
    clearOnSuccess: true,
    fieldOfCode: { INVALID_CURRENT_PASSWORD: 'currentPassword', EMAIL_TAKEN: 'email' },
  });
  const { errors } = form.formState;

  return (
    <form
      onSubmit={onSubmit}
      onChange={() => setSentTo(null)}
      noValidate
      className="flex flex-col gap-4"
    >
      <TextField
        {...form.register('email')}
        type="email"
        autoComplete="email"
        label={t('profile.security.newEmail')}
        error={errors.email?.message}
      />
      <TextField
        {...form.register('currentPassword')}
        type="password"
        autoComplete="current-password"
        label={t('profile.security.currentPassword')}
        error={errors.currentPassword?.message}
      />
      <FormError error={formError} />
      <SubmitButton isPending={isPending}>{t('profile.security.sendLink')}</SubmitButton>
      <output className="empty:hidden">
        {sentTo && (
          <Trans
            i18nKey="profile.security.linkSent"
            values={{ email: sentTo }}
            components={{ b: <b className="wrap-anywhere text-chalk" /> }}
          />
        )}
      </output>
      <p>{t('profile.security.emailNote')}</p>
    </form>
  );
}
