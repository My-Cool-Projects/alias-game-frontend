import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { roomPath } from '../../app/paths.ts';
import { ChoiceField } from '../../shared/forms/ChoiceField.tsx';
import { FormError } from '../../shared/forms/FormError.tsx';
import { SelectField } from '../../shared/forms/SelectField.tsx';
import { SubmitButton } from '../../shared/forms/SubmitButton.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { useApiForm } from '../../shared/forms/use-api-form.ts';
import { Notice } from '../../shared/ui/Notice.tsx';
import { syncRoom } from './live-room.ts';
import { rememberEntered } from './room-queries.ts';
import { newRoomSchema, TARGET_SCORE } from './room-schemas.ts';
import {
  createRoom,
  GAME_LANGUAGES,
  isGameLanguage,
  ROUND_SECONDS,
  type GameLanguage,
  type Theme,
} from './rooms-api.ts';
import { languageName, useThemeTitle } from './use-room-text.ts';

const LANGUAGE_OPTIONS = GAME_LANGUAGES.map((language) => ({
  value: language,
  label: languageName(language),
  lang: language,
}));

const themesIn = (themes: Theme[], language: GameLanguage) =>
  themes.filter(({ words }) => words[language] > 0);

const firstThemeIn = (themes: Theme[], language: GameLanguage) =>
  String(themesIn(themes, language)[0]?.id ?? '');

export function CreateRoomForm({ themes }: { themes: Theme[] }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const themeTitle = useThemeTitle();
  // Only a first guess: the player may well play in another language.
  const language = isGameLanguage(i18n.language) ? i18n.language : 'en';
  const { form, onSubmit, isPending, formError } = useApiForm({
    schema: newRoomSchema,
    defaultValues: {
      language,
      themeId: firstThemeIn(themes, language),
      roundSeconds: '60',
      targetScore: String(TARGET_SCORE.default),
    },
    send: (values) =>
      createRoom({
        language: values.language,
        themeId: Number(values.themeId),
        roundSeconds: Number(values.roundSeconds),
        targetScore: Number(values.targetScore),
      }),
    onSuccess: (_, room) => {
      rememberEntered(room);
      void syncRoom();
      void navigate(roomPath(room.code), { replace: true });
    },
  });
  const { errors } = form.formState;
  const playable = themesIn(themes, useWatch({ control: form.control, name: 'language' }));

  /** Keeps the chosen theme if it has words in the new language too. */
  const onLanguageChange = () => {
    const { language: chosen, themeId } = form.getValues();
    if (themesIn(themes, chosen).some(({ id }) => String(id) === themeId)) return;
    form.setValue('themeId', firstThemeIn(themes, chosen));
    form.clearErrors('themeId');
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <SelectField
        {...form.register('language', { onChange: onLanguageChange })}
        label={t('lobby.create.language')}
        options={LANGUAGE_OPTIONS}
      />
      {playable.length > 0 ? (
        <ChoiceField
          {...form.register('themeId')}
          label={t('lobby.create.theme')}
          options={playable.map((theme) => ({ value: String(theme.id), label: themeTitle(theme) }))}
          error={errors.themeId?.message}
        />
      ) : (
        <Notice>{t('lobby.create.noThemes')}</Notice>
      )}
      <ChoiceField
        {...form.register('roundSeconds')}
        label={t('lobby.create.roundTime')}
        options={ROUND_SECONDS.map((seconds) => ({
          value: String(seconds),
          label: t('lobby.seconds', { count: seconds }),
        }))}
        error={errors.roundSeconds?.message}
      />
      <TextField
        {...form.register('targetScore')}
        inputMode="numeric"
        autoComplete="off"
        label={t('lobby.create.targetScore')}
        hint={t('lobby.create.targetScoreHint')}
        error={errors.targetScore?.message}
      />
      <FormError error={formError} />
      {playable.length > 0 && (
        <SubmitButton isPending={isPending}>{t('lobby.create.submit')}</SubmitButton>
      )}
    </form>
  );
}
