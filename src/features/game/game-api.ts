import { z } from 'zod';

import { ApiError } from '../../shared/api/api-error.ts';
import { sendEvent } from '../../shared/socket/game-socket.ts';
import { TEAMS } from '../lobby/rooms-api.ts';

// The contract: docs/socket-events.md of the backend, "Server to client" and "Client to server".

/** A moment by the server's clock, in ms. */
const moment = z.iso.datetime().transform((text) => Date.parse(text));

const roundBody = z.object({
  number: z.number(),
  /** Whose turn it is: the team of the explainer. */
  teamNo: z.literal(TEAMS),
  explainerId: z.string(),
  status: z.enum(['ready', 'active', 'paused']),
  /** Only of an active round. */
  endsAt: moment.nullable(),
  /** Only of a paused round. */
  remainingMs: z.number().nullable(),
  skipsUsed: z.number(),
  /** Of this round so far, oldest first. A server from before the field does not tell them. */
  guessedWords: z.array(z.object({ text: z.string(), guessedBy: z.string() })).default([]),
});

export const gameBody = z.object({
  code: z.string(),
  /** Of this game: the next one in the room starts over. */
  version: z.number(),
  status: z.enum(['active', 'paused', 'finished', 'aborted']),
  startedAt: moment,
  teams: z.array(z.object({ teamNo: z.literal(TEAMS), score: z.number() })),
  players: z.array(z.object({ userId: z.string(), teamNo: z.literal(TEAMS) })),
  round: roundBody.nullable(),
  serverTime: moment,
});

export const roundStartedBody = z.object({ serverTime: moment });

export const wordBody = z.object({
  code: z.string(),
  /** The round. */
  number: z.number(),
  /** The place of the word in its round. */
  wordNumber: z.number(),
  text: z.string(),
});

export const wordGuessedBody = z.object({
  code: z.string(),
  /** The round. */
  number: z.number(),
  text: z.string(),
  guessedBy: z.string(),
});

export type GameState = z.infer<typeof gameBody>;
export type Round = z.infer<typeof roundBody>;
export type SecretWord = z.infer<typeof wordBody>;
export type GuessedWord = z.infer<typeof wordGuessedBody>;

export const startRound = (code: string) => sendEvent('round:start', { code });

export async function skipWord({ code, wordNumber }: SecretWord): Promise<void> {
  try {
    await sendEvent('word:skip', { code, wordNumber });
  } catch (error) {
    // Guessed or skipped a moment ago: the next word is on its way.
    if (!(error instanceof ApiError && error.code === 'WORD_CHANGED')) throw error;
  }
}
