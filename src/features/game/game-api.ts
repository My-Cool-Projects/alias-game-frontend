import { z } from 'zod';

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

export type GameState = z.infer<typeof gameBody>;
export type Round = z.infer<typeof roundBody>;

export const startRound = (code: string) => sendEvent('round:start', { code });
