import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { sendAsPlayer } from '../../shared/session/session.ts';

const count = z.number().int().nonnegative();

const statsBody = z.object({
  games: count,
  wins: count,
  draws: count,
  losses: count,
  wordsGuessed: count,
  wordsExplained: count,
  wordsSkipped: count,
});

/** A game counts a moment after its end: the server records it in the background. */
export const statsQuery = queryOptions({
  queryKey: ['my-stats'],
  queryFn: async () => statsBody.parse(await sendAsPlayer({ method: 'GET', path: '/me/stats' })),
});
