import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PATHS } from '../../app/paths.ts';
import { Checkbox } from '../../shared/forms/Checkbox.tsx';
import { FormError } from '../../shared/forms/FormError.tsx';
import { SubmitButton } from '../../shared/forms/SubmitButton.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { useApiForm } from '../../shared/forms/use-api-form.ts';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { register } from './auth-api.ts';
import { registerSchema } from './auth-schemas.ts';
import { AuthScreen } from './AuthScreen.tsx';
import { CheckMail } from './CheckMail.tsx';

export function RegisterPage() {
  const { t, i18n } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { form, onSubmit, isPending, formError } = useApiForm({
    schema: registerSchema,
    defaultValues: { email: '', nickname: '', dataConsent: false },
    // The language of the interface is the language of the emails too.
    send: (values) => register({ ...values, uiLocale: i18n.language }),
    onSuccess: ({ email }) => setSentTo(email),
    fieldOfCode: { EMAIL_TAKEN: 'email', NICKNAME_TAKEN: 'nickname' },
  });
  const { errors } = form.formState;

  if (sentTo) return <CheckMail email={sentTo} kind="activation" />;
  return (
    <AuthScreen headline={t('auth.register.headline')} title={t('auth.register.title')}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          {...form.register('email')}
          type="email"
          autoComplete="email"
          label={t('auth.email')}
          error={errors.email?.message}
        />
        <TextField
          {...form.register('nickname')}
          autoComplete="nickname"
          autoCapitalize="none"
          spellCheck={false}
          label={t('auth.nickname')}
          hint={t('auth.nicknameHint')}
          error={errors.nickname?.message}
        />
        <Checkbox
          {...form.register('dataConsent')}
          label={t('auth.register.consent')}
          error={errors.dataConsent?.message}
        />
        <p>
          <TextLink to={PATHS.privacy} newTab>
            {t('privacy.link')} <span className="sr-only">{t('privacy.inNewTab')}</span>
          </TextLink>
        </p>
        <FormError error={formError} />
        <SubmitButton isPending={isPending}>{t('auth.register.submit')}</SubmitButton>
      </form>
      <p>
        {t('auth.register.hasAccount')} <TextLink to={PATHS.login}>{t('login')}</TextLink>
      </p>
    </AuthScreen>
  );
}
