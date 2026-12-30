import { z } from 'zod';

import { ApiError } from '../../shared/api/api-error.ts';
import { sendAsPlayer } from '../../shared/session/session.ts';

// The contract: Swagger UI of the backend, /api/docs, tags "rooms", "themes" and "me".

/** The languages the words of a game can be in, whatever the interface speaks. */
export const GAME_LANGUAGES = ['en', 'ru', 'uk'] as const;
export type GameLanguage = (typeof GAME_LANGUAGES)[number];

export const isGameLanguage = (code: string): code is GameLanguage =>
  GAME_LANGUAGES.some((language) => language === code);

export const ROUND_SECONDS = [30, 60, 90] as const;

export const TEAMS = [1, 2] as const;
export type TeamNumber = (typeof TEAMS)[number];
export const TEAM_MIN_PLAYERS = 2;
export const TEAM_MAX_PLAYERS = 6;

const titles = z.record(z.enum(GAME_LANGUAGES), z.string());

const themeBody = z.object({
  id: z.number(),
  titles,
  /** Words per game language. */
  words: z.record(z.enum(GAME_LANGUAGES), z.number()),
});

const playerBody = z.object({
  userId: z.string(),
  nickname: z.string(),
  /** null until the player picks a team. */
  teamNo: z.literal(TEAMS).nullable(),
  /** Only the socket tells it: REST leaves it out. */
  online: z.boolean().optional(),
});

export const roomBody = z.object({
  code: z.string(),
  language: z.enum(GAME_LANGUAGES),
  theme: z.object({ id: z.number(), titles }),
  roundSeconds: z.number(),
  targetScore: z.number(),
  status: z.enum(['lobby', 'playing']),
  hostId: z.string(),
  rules: z.object({
    guessPoints: z.number(),
    skipLimit: z.number(),
    skipPenalty: z.number(),
    /** Words guessed in a row for the bonus, once per round. */
    streakLength: z.number(),
    streakBonus: z.number(),
  }),
  /** Goes up with every change: a snapshot with a lower one is older. */
  version: z.number(),
  players: z.array(playerBody),
});

export type Theme = z.infer<typeof themeBody>;
export type Player = z.infer<typeof playerBody>;
export type Room = z.infer<typeof roomBody>;

export interface NewRoom {
  language: GameLanguage;
  themeId: number;
  roundSeconds: number;
  targetScore: number;
}

export const getThemes = async (): Promise<Theme[]> =>
  z.array(themeBody).parse(await sendAsPlayer({ method: 'GET', path: '/themes' }));

/** The room the player is in, or null. */
export const getMyRoom = async (): Promise<Room | null> =>
  roomBody.nullable().parse(await sendAsPlayer({ method: 'GET', path: '/me/room' }));

export const getRoom = async (code: string): Promise<Room> =>
  roomBody.parse(await sendAsPlayer({ method: 'GET', path: roomPath(code) }));

export const createRoom = async (body: NewRoom): Promise<Room> =>
  roomBody.parse(await sendAsPlayer({ method: 'POST', path: '/rooms', body }));

export const joinRoom = async (code: string): Promise<Room> =>
  roomBody.parse(await sendAsPlayer({ method: 'POST', path: `${roomPath(code)}/join` }));

export async function leaveRoom(code: string): Promise<void> {
  try {
    await sendAsPlayer({ method: 'POST', path: `${roomPath(code)}/leave` });
  } catch (error) {
    // Out of the room already: removed by the host, or the room is closed.
    const isOut =
      error instanceof ApiError && ['NOT_IN_ROOM', 'ROOM_NOT_FOUND'].includes(error.code);
    if (!isOut) throw error;
  }
}

const roomPath = (code: string) => `/rooms/${encodeURIComponent(code)}`;
