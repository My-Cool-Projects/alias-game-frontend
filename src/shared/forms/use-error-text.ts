import { useTranslation } from 'react-i18next';

import { en } from '../../i18n/locales/en.ts';
import { ApiError } from '../api/api-error.ts';

type ErrorCode = keyof typeof en.errors;

const isErrorCode = (code: string): code is ErrorCode => Object.hasOwn(en.errors, code);

/** Translates error codes: those of the API and those of the forms, which are the same. */
export function useErrorText() {
  const { t } = useTranslation();
  return {
    fieldError: (code: string) => t(`errors.${isErrorCode(code) ? code : 'INVALID_VALUE'}`),
    requestError: (error: Error) => {
      const code = error instanceof ApiError ? error.code : 'SERVER_ERROR';
      const seconds = Math.ceil((error instanceof ApiError && error.retryAfter) || 60);
      const minutes = Math.ceil(seconds / 60);
      return t(`errors.${isErrorCode(code) ? code : 'SERVER_ERROR'}`, { minutes, seconds });
    },
  };
}
