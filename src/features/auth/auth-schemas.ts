import { z } from 'zod';

// The rules of the backend, src/users/user.validation.ts. The messages are its error codes.

/** Deliberately loose: the server has the last word on what an email is. */
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const NICKNAME_PATTERN = /^[A-Za-z0-9_-]+$/;

const email = z
  .string()
  .trim()
  .min(1, 'MUST_NOT_BE_EMPTY')
  .max(255, 'MAX_STRING_LENGTH_255')
  .regex(EMAIL_PATTERN, 'INVALID_EMAIL');

export const nicknameRules = z
  .string()
  .trim()
  .min(3, 'MIN_STRING_LENGTH_3')
  .max(20, 'MAX_STRING_LENGTH_20')
  .regex(NICKNAME_PATTERN, 'INVALID_NICKNAME_CHARACTERS');

/** No minimum length: a password set under older rules must still work. */
const currentPassword = z.string().min(1, 'MUST_NOT_BE_EMPTY').max(128, 'MAX_STRING_LENGTH_128');

export const loginSchema = z.object({ email, password: currentPassword });

export const registerSchema = z.object({
  email,
  nickname: nicknameRules,
  dataConsent: z.boolean().refine((checked) => checked, 'DATA_CONSENT_REQUIRED'),
});

export const emailSchema = z.object({ email });

export const changeEmailSchema = z.object({ email, currentPassword });

export const newPasswordSchema = z
  .object({
    password: z.string().min(8, 'MIN_STRING_LENGTH_8').max(128, 'MAX_STRING_LENGTH_128'),
    passwordConfirmation: z.string(),
  })
  .refine((values) => values.password === values.passwordConfirmation, {
    path: ['passwordConfirmation'],
    message: 'PASSWORDS_DO_NOT_MATCH',
  });

export const changePasswordSchema = newPasswordSchema.safeExtend({ currentPassword });
