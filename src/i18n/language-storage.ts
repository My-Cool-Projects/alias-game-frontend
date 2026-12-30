import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from './languages.ts';

const STORAGE_KEY = 'alias.language';

/** The language chosen on this device, or the default one. */
export function readLanguage(): LanguageCode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isLanguageCode(stored) ? stored : DEFAULT_LANGUAGE;
  } catch {
    // The browser may forbid storage: the choice then lasts until the page is closed.
    return DEFAULT_LANGUAGE;
  }
}

export function saveLanguage(code: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // See readLanguage.
  }
}
