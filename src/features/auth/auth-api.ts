import { z } from 'zod';

import { ApiError } from '../../shared/api/api-error.ts';
import { send } from '../../shared/api/http.ts';
import { endSession, sendAsPlayer, startSession } from '../../shared/session/session.ts';

// The contract: Swagger UI of the backend, /api/docs, tag "auth".

const post = (path: string, body: object) => send({ method: 'POST', path: `/auth/${path}`, body });

export async function login(credentials: { email: string; password: string }): Promise<void> {
  const body = z.object({ accessToken: z.string() }).parse(await post('login', credentials));
  startSession(body.accessToken);
}

export async function logout(): Promise<void> {
  try {
    await sendAsPlayer({ method: 'POST', path: '/auth/logout' });
  } catch (error) {
    // 401: the session is over already.
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
  }
  endSession();
}

export const register = (account: {
  email: string;
  nickname: string;
  dataConsent: boolean;
  uiLocale: string;
}) => post('register', account);

export interface NewPassword {
  token: string;
  password: string;
  passwordConfirmation: string;
}

export const activate = (body: NewPassword) => post('activate', body);
export const resetPassword = (body: NewPassword) => post('password/reset', body);
export const confirmEmail = (token: string) => post('email/confirm', { token });

/** Both email a link, and both make the previous one stop working. */
export const requestLink = {
  activation: (email: string) => post('activation/resend', { email }),
  reset: (email: string) => post('password/forgot', { email }),
};

export type LinkKind = keyof typeof requestLink;

const postAsPlayer = (path: string, body: object) => sendAsPlayer({ method: 'POST', path, body });

export const changePassword = (body: {
  currentPassword: string;
  password: string;
  passwordConfirmation: string;
}) => postAsPlayer('/me/password', body);

/** Emails a link to the new address; it makes the previous one stop working. */
export const requestEmailChange = (body: { email: string; currentPassword: string }) =>
  postAsPlayer('/me/email', body);
