import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { LANGUAGES } from '../../i18n/languages.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { SelectField } from '../../shared/forms/SelectField.tsx';
import { SubmitButton } from '../../shared/forms/SubmitButton.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { useApiForm } from '../../shared/forms/use-api-form.ts';
import { queryClient } from '../../shared/query-client.ts';
import { updateProfile, type Profile } from '../../shared/session/use-profile.ts';
import { nicknameRules } from '../auth/auth-schemas.ts';
import { myRoomQuery } from '../lobby/room-queries.ts';

const profileSchema = z.object({
  nickname: nicknameRules,
  uiLocale: z.enum(LANGUAGES.map(({ code }) => code)),
});

/** Sends what has changed only: the server refuses a request that changes nothing. */
async function save(profile: Profile, values: z.infer<typeof profileSchema>): Promise<void> {
  const nickname = values.nickname === profile.nickname ? undefined : values.nickname;
  const uiLocale = values.uiLocale === profile.uiLocale ? undefined : values.uiLocale;
  if (!nickname && !uiLocale) return;
  await updateProfile({ nickname, uiLocale });
  if (!nickname) return;
  // The room has the nicknames of its players.
  void queryClient.invalidateQueries({ queryKey: myRoomQuery.queryKey });
  void queryClient.invalidateQueries({ queryKey: ['room'] });
}

export function ProfileForm({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const [isSaved, setSaved] = useState(false);
  const { form, onSubmit, isPending, formError } = useApiForm({
    schema: profileSchema,
    defaultValues: { nickname: profile.nickname, uiLocale: profile.uiLocale },
    send: (values) => save(profile, values),
    onSuccess: () => setSaved(true),
    fieldOfCode: { NICKNAME_TAKEN: 'nickname' },
  });

  return (
    <form
      onSubmit={onSubmit}
      onChange={() => setSaved(false)}
      noValidate
      className="flex flex-col gap-4"
    >
      <TextField
        {...form.register('nickname')}
        autoComplete="nickname"
        autoCapitalize="none"
        spellCheck={false}
        label={t('auth.nickname')}
        hint={t('auth.nicknameHint')}
        error={form.formState.errors.nickname?.message}
      />
      <SelectField
        {...form.register('uiLocale')}
        label={t('language')}
        options={LANGUAGES.map(({ code, name }) => ({ value: code, label: name, lang: code }))}
      />
      <FormError error={formError} />
      <SubmitButton isPending={isPending}>{t('profile.save')}</SubmitButton>
      <output className="text-center font-bold text-chalk empty:hidden">
        {isSaved && t('profile.saved')}
      </output>
    </form>
  );
}
