import { queryOptions } from '@tanstack/react-query';

import { queryClient } from '../../shared/query-client.ts';
import { getMyRoom, getRoom, getThemes, type Room } from './rooms-api.ts';

export const themesQuery = queryOptions({ queryKey: ['themes'], queryFn: getThemes });

export const myRoomQuery = queryOptions({ queryKey: ['my-room'], queryFn: getMyRoom });

export const roomQuery = (code: string) =>
  queryOptions({ queryKey: ['room', code], queryFn: () => getRoom(code) });

/** Keeps the server's answer after the player entered a room, so its page opens at once. */
export function rememberEntered(room: Room): void {
  queryClient.setQueryData(myRoomQuery.queryKey, room);
  queryClient.setQueryData(roomQuery(room.code).queryKey, room);
}

export const rememberLeft = () => queryClient.setQueryData(myRoomQuery.queryKey, null);
