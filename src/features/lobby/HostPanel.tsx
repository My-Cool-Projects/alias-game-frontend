import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ApiError } from '../../shared/api/api-error.ts';
import { ChoiceField } from '../../shared/forms/ChoiceField.tsx';
import { FormError } from '../../shared/forms/FormError.tsx';
import { SelectField } from '../../shared/forms/SelectField.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { LoadState } from '../../shared/LoadState.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { themesQuery } from './room-queries.ts';
import { targetScoreSchema } from './room-schemas.ts';
import { isGameLanguage, ROUND_SECONDS, type Room } from './rooms-api.ts';
import { StartGame } from './StartGame.tsx';
import { LANGUAGE_OPTIONS, themesIn } from './theme-options.ts';
import { useThemeTitle } from './use-room-text.ts';
import { useSettings } from './use-settings.ts';

/** The settings as the host sees them, who changes them and starts the game. */
export function HostPanel({ room }: { room: Room }) {
  const { t } = useTranslation();
  const themeTitle = useThemeTitle();
  const themes = useQuery(themesQuery);
  const { settings, error, change, settle } = useSettings(room);
  const { language, themeId } = settings;

  /** What the host is typing; null when the field shows the score of the room. */
  const [scoreText, setScoreText] = useState<string | null>(null);
  const [scoreError, setScoreError] = useState<string>();
  const scoreField = useRef<HTMLInputElement>(null);

  /** False when what is typed is not a score. */
  const saveScore = (): boolean => {
    if (scoreText === null) return true;
    const score = targetScoreSchema.safeParse(scoreText);
    if (!score.success) {
      setScoreError(score.error.issues[0]?.message);
      return false;
    }
    setScoreText(null);
    setScoreError(undefined);
    if (Number(score.data) !== settings.targetScore) change({ targetScore: Number(score.data) });
    return true;
  };

  const title = t('lobby.room.settings');
  if (!themes.data) {
    return (
      <Panel title={title}>
        <LoadState
          error={themes.error}
          loading={t('lobby.create.loading')}
          retry={() => void themes.refetch()}
        />
      </Panel>
    );
  }

  const changeLanguage = (chosen: string) => {
    if (!isGameLanguage(chosen)) return;
    const playable = themesIn(themes.data, chosen);
    const theme = playable.find(({ id }) => id === themeId) ?? playable[0];
    // Together: the server refuses a language in which the theme has no words.
    if (theme) change({ language: chosen, themeId: theme.id });
  };
  const themeError =
    error instanceof ApiError && error.details.find(({ field }) => field === 'themeId')?.code;

  return (
    <Panel title={title}>
      <SelectField
        label={t('lobby.create.language')}
        value={language}
        onChange={({ target }) => changeLanguage(target.value)}
        options={LANGUAGE_OPTIONS.filter(
          ({ value }) => value === language || themesIn(themes.data, value).length > 0,
        )}
      />
      <ChoiceField
        name="themeId"
        label={t('lobby.create.theme')}
        value={String(themeId)}
        onChange={({ target }) => change({ themeId: Number(target.value) })}
        options={themesIn(themes.data, language).map((theme) => ({
          value: String(theme.id),
          label: themeTitle(theme),
        }))}
        error={themeError || undefined}
      />
      <ChoiceField
        name="roundSeconds"
        label={t('lobby.create.roundTime')}
        value={String(settings.roundSeconds)}
        onChange={({ target }) => change({ roundSeconds: Number(target.value) })}
        options={ROUND_SECONDS.map((seconds) => ({
          value: String(seconds),
          label: t('lobby.seconds', { count: seconds }),
        }))}
      />
      <TextField
        ref={scoreField}
        label={t('lobby.create.targetScore')}
        hint={t('lobby.create.targetScoreHint')}
        inputMode="numeric"
        autoComplete="off"
        value={scoreText ?? String(settings.targetScore)}
        onChange={({ target }) => setScoreText(target.value)}
        onBlur={saveScore}
        onKeyDown={({ key }) => {
          if (key === 'Enter') saveScore();
        }}
        error={scoreError}
      />
      <FormError error={themeError ? null : error} />
      <StartGame
        room={room}
        settle={async () => {
          if (saveScore()) return settle();
          scoreField.current?.focus();
          return false;
        }}
      />
    </Panel>
  );
}
