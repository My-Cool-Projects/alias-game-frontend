import { create } from 'zustand';

import type { GameState } from './game-api.ts';

interface GameStore {
  /** The newest snapshot of the running game. */
  game: GameState | null;
  /** How far the server's clock is ahead of the one here, in ms; null until the server tells. */
  clockOffset: number | null;
}

const EMPTY: GameStore = { game: null, clockOffset: null };

export const useGame = create<GameStore>()(() => EMPTY);

const isOlder = (one: GameState, other: GameState) =>
  one.startedAt === other.startedAt ? one.version < other.version : one.startedAt < other.startedAt;

/** Snapshots come from several servers, so they may come out of order. */
export function rememberGame(game: GameState): void {
  useGame.setState(({ game: known }) =>
    known?.code === game.code && isOlder(game, known) ? {} : { game },
  );
}

/**
 * Every message is late by its way here, which makes the server's clock look behind. The largest
 * offset is of the fastest message, and so the closest to the truth.
 */
export function rememberServerTime(serverTime: number): void {
  const offset = serverTime - Date.now();
  useGame.setState(({ clockOffset }) => ({ clockOffset: Math.max(clockOffset ?? offset, offset) }));
}

/** After a break the clock here may have been set, or the computer may have slept. */
export const forgetServerTime = () => useGame.setState({ clockOffset: null });

export const clearGame = () => useGame.setState(EMPTY);
