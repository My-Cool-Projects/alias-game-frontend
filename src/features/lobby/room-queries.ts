import { queryOptions } from '@tanstack/react-query';

import { queryClient } from '../../shared/query-client.ts';
import { getMyRoom, getRoom, getThemes, type Room } from './rooms-api.ts';

export const themesQuery = queryOptions({ queryKey: ['themes'], queryFn: getThemes });

export const myRoomQuery = queryOptions({ queryKey: ['my-room'], queryFn: getMyRoom });

export const roomQuery = (code: string) =>
  queryOptions({ queryKey: ['room', code], queryFn: async () => newest(await getRoom(code)) });

/** Snapshots come over REST and the socket, from several servers, so they may come out of order. */
function newest(room: Room): Room {
  const known = queryClient.getQueryData<Room>(['room', room.code]);
  return known && known.version > room.version ? known : room;
}

/** Keeps a snapshot of the room the player is in, so its page opens at once and stays current. */
export function rememberEntered(room: Room): void {
  const current = newest(room);
  queryClient.setQueryData(myRoomQuery.queryKey, current);
  queryClient.setQueryData(roomQuery(room.code).queryKey, current);
}

export const rememberLeft = () => queryClient.setQueryData(myRoomQuery.queryKey, null);
