import type { TeamNumber } from './rooms-api.ts';

/** The gradient of each team, for `bg-linear-*`. */
export const TEAM_COLORS: Record<TeamNumber, string> = {
  1: 'from-ink to-violet',
  2: 'from-plum to-rose',
};
