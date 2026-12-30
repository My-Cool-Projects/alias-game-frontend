import { GAME_LANGUAGES, type GameLanguage, type Theme } from './rooms-api.ts';
import { languageName } from './use-room-text.ts';

export const LANGUAGE_OPTIONS = GAME_LANGUAGES.map((language) => ({
  value: language,
  label: languageName(language),
  lang: language,
}));

/** The themes that have words in a language. */
export const themesIn = (themes: Theme[], language: GameLanguage) =>
  themes.filter(({ words }) => words[language] > 0);
