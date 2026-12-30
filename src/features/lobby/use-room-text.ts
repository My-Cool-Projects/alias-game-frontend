import { useTranslation } from 'react-i18next';

import { isGameLanguage, type GameLanguage, type Theme } from './rooms-api.ts';

const LANGUAGE_NAMES: Record<GameLanguage, string> = {
  en: 'English',
  ru: 'Русский',
  uk: 'Українська',
};

export const languageName = (language: GameLanguage) => LANGUAGE_NAMES[language];

/** The title of a theme in the language of the interface; English for one the backend lacks. */
export function useThemeTitle() {
  const { i18n } = useTranslation();
  return ({ titles }: Pick<Theme, 'titles'>) =>
    titles[isGameLanguage(i18n.language) ? i18n.language : 'en'];
}
