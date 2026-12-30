import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { i18n } from '../../i18n/index.ts';
import { queryClient } from '../query-client.ts';
import { sendAsPlayer, useSession } from './session.ts';

const profileBody = z.object({
  id: z.string(),
  email: z.string(),
  nickname: z.string(),
  role: z.enum(['player', 'admin']),
  uiLocale: z.enum(['en', 'ru', 'uk']),
});

export type Profile = z.infer<typeof profileBody>;

const profileQuery = queryOptions({
  queryKey: ['me'],
  queryFn: async () => profileBody.parse(await sendAsPlayer({ method: 'GET', path: '/me' })),
});

/** The signed-in player's own account. */
export const useProfile = () => useQuery(profileQuery);

export async function updateProfile(
  changes: Partial<Pick<Profile, 'nickname' | 'uiLocale'>>,
): Promise<Profile> {
  const body = await sendAsPlayer({ method: 'PATCH', path: '/me', body: changes });
  const profile = profileBody.parse(body);
  // An answer still on its way may be older than this one.
  await queryClient.cancelQueries({ queryKey: profileQuery.queryKey });
  queryClient.setQueryData(profileQuery.queryKey, profile);
  return profile;
}

/**
 * Shows the app in the language of the player's account, on whatever device they sign in. A guest's
 * language is only kept in the browser. Returns how to stop.
 */
export function followProfileLanguage(): () => void {
  const load = () => void queryClient.prefetchQuery(profileQuery);
  const stops = [
    useSession.subscribe(({ status }, previous) => {
      if (status === 'player' && previous.status !== 'player') load();
    }),
    queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'success') return;
      if (event.query.queryKey[0] !== profileQuery.queryKey[0]) return;
      const language = queryClient.getQueryData(profileQuery.queryKey)?.uiLocale;
      if (language && language !== i18n.language) void i18n.changeLanguage(language);
    }),
  ];
  return () => stops.forEach((stop) => stop());
}
