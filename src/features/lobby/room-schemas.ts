import { z } from 'zod';

import { GAME_LANGUAGES } from './rooms-api.ts';

// The rules of the backend, src/rooms/rooms.constants.ts. The messages are error codes.

/** Without the look-alikes 0/O and 1/I/L. */
const ROOM_CODE_PATTERN = /^[A-HJKMNP-Z2-9]{8}$/;

export const joinSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'MUST_NOT_BE_EMPTY')
    .regex(ROOM_CODE_PATTERN, 'INVALID_ROOM_CODE'),
});

export const TARGET_SCORE = { default: 30, min: 10, max: 100 };

const isTargetScore = (text: string) => {
  const score = Number(text);
  return Number.isInteger(score) && score >= TARGET_SCORE.min && score <= TARGET_SCORE.max;
};

export const targetScoreSchema = z
  .string()
  .trim()
  .refine(isTargetScore, 'TARGET_SCORE_OUT_OF_RANGE');

/** The values as the inputs hold them: text. */
export const newRoomSchema = z.object({
  language: z.enum(GAME_LANGUAGES),
  themeId: z.string(),
  roundSeconds: z.string(),
  targetScore: targetScoreSchema,
});
