import { ApiError } from '../../shared/api/api-error.ts';

/** Whether a link from an email does not work any more: used, replaced or too old. */
export const isDeadLink = (error: Error | null) =>
  error instanceof ApiError && (error.code === 'TOKEN_INVALID' || error.code === 'TOKEN_EXPIRED');
