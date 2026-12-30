import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { sendAsPlayer } from './session.ts';

const profileBody = z.object({
  id: z.string(),
  email: z.string(),
  nickname: z.string(),
  role: z.enum(['player', 'admin']),
  uiLocale: z.enum(['en', 'ru', 'uk']),
});

/** The signed-in player's own account. */
export function useProfile() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => profileBody.parse(await sendAsPlayer({ method: 'GET', path: '/me' })),
  });
}
