import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { readLanguage, saveLanguage } from './language-storage.ts';
import { DEFAULT_LANGUAGE, LANGUAGES } from './languages.ts';

i18n.on('languageChanged', (code) => {
  document.documentElement.lang = code;
  saveLanguage(code);
});

void i18n.use(initReactI18next).init({
  lng: readLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES.map(({ code }) => code),
  resources: Object.fromEntries(LANGUAGES.map(({ code, translation }) => [code, { translation }])),
  // React escapes the values itself.
  interpolation: { escapeValue: false },
});

export { i18n };
