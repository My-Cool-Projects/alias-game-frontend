import { en, type Translation } from './locales/en.ts';
import { ru } from './locales/ru.ts';
import { uk } from './locales/uk.ts';

/**
 * The interface languages, in the order of the language menu. To add one, write its
 * `locales/<code>.ts` and list it here. `name` is the language's own name.
 */
export const LANGUAGES = [
  { code: 'en', name: 'English', translation: en },
  { code: 'ru', name: 'Русский', translation: ru },
  { code: 'uk', name: 'Українська', translation: uk },
] as const satisfies readonly { code: string; name: string; translation: Translation }[];

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

export function isLanguageCode(value: unknown): value is LanguageCode {
  return LANGUAGES.some(({ code }) => code === value);
}
