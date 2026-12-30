import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PATHS } from '../../app/paths.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { SubmitButton } from '../../shared/forms/SubmitButton.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { useApiForm } from '../../shared/forms/use-api-form.ts';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { requestLink, type LinkKind } from './auth-api.ts';
import { emailSchema } from './auth-schemas.ts';
import { AuthScreen } from './AuthScreen.tsx';
import { CheckMail } from './CheckMail.tsx';

interface EmailLinkFormProps {
  kind: LinkKind;
  headline: string;
  title: string;
  text: string;
  submit: string;
}

/** Asks for an email and sends a link to it. */
export function EmailLinkForm({ kind, headline, title, text, submit }: EmailLinkFormProps) {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { form, onSubmit, isPending, formError } = useApiForm({
    schema: emailSchema,
    defaultValues: { email: '' },
    send: ({ email }) => requestLink[kind](email),
    onSuccess: ({ email }) => setSentTo(email),
    fieldOfCode: { ACCOUNT_NOT_FOUND: 'email' },
  });

  if (sentTo) return <CheckMail email={sentTo} kind={kind} />;
  return (
    <AuthScreen headline={headline} title={title} words="night">
      <p>{text}</p>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          {...form.register('email')}
          type="email"
          autoComplete="username"
          label={t('auth.email')}
          error={form.formState.errors.email?.message}
        />
        <FormError error={formError} />
        <SubmitButton isPending={isPending}>{submit}</SubmitButton>
      </form>
      <div>
        <TextLink to={PATHS.login}>{t('auth.backToLogin')}</TextLink>
      </div>
    </AuthScreen>
  );
}
