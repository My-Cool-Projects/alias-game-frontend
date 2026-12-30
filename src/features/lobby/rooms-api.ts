import { z } from 'zod';

import { sendAsPlayer } from '../../shared/session/session.ts';

// The contract: Swagger UI of the backend, /api/docs, tags "rooms", "themes" and "me".

/** The languages the words of a game can be in, whatever the interface speaks. */
export const GAME_LANGUAGES = ['en', 'ru', 'uk'] as const;
export type GameLanguage = (typeof GAME_LANGUAGES)[number];

export const isGameLanguage = (code: string): code is GameLanguage =>
  GAME_LANGUAGES.some((language) => language === code);

export const ROUND_SECONDS = [30, 60, 90] as const;

const titles = z.record(z.enum(GAME_LANGUAGES), z.string());

const themeBody = z.object({
  id: z.number(),
  titles,
  /** Words per game language. */
  words: z.record(z.enum(GAME_LANGUAGES), z.number()),
});

export const roomBody = z.object({
  code: z.string(),
  language: z.enum(GAME_LANGUAGES),
  theme: z.object({ id: z.number(), titles }),
  roundSeconds: z.number(),
  targetScore: z.number(),
  hostId: z.string(),
  /** Goes up with every change: a snapshot with a lower one is older. */
  version: z.number(),
  players: z.array(z.object({ userId: z.string(), nickname: z.string() })),
});

export type Theme = z.infer<typeof themeBody>;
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

export const leaveRoom = (code: string) =>
  sendAsPlayer({ method: 'POST', path: `${roomPath(code)}/leave` });

const roomPath = (code: string) => `/rooms/${encodeURIComponent(code)}`;
