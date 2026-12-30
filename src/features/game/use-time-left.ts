import { useEffect, useState } from 'react';

import { useGame } from './game-store.ts';

const TICK_MS = 200;

/** The time until a moment by the clock of the server, in ms; 0 after it. */
export function useTimeLeft(until: number): number {
  const offset = useGame(({ clockOffset }) => clockOffset ?? 0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return Math.max(until - (now + offset), 0);
}

/** "0:42" */
export const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
