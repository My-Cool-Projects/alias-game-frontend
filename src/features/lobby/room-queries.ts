import { queryOptions } from '@tanstack/react-query';

import { queryClient } from '../../shared/query-client.ts';
import { clearChat } from '../chat/chat-store.ts';
import { closeResults } from '../game/game-store.ts';
import { rememberRemoved } from './removed.ts';
import { getMyRoom, getRoom, getThemes, type Room } from './rooms-api.ts';

export const themesQuery = queryOptions({ queryKey: ['themes'], queryFn: getThemes });

export const myRoomQuery = queryOptions({ queryKey: ['my-room'], queryFn: getMyRoom });

export const roomQuery = (code: string) =>
  queryOptions({ queryKey: ['room', code], queryFn: async () => newest(await getRoom(code)) });

/**
 * Snapshots come over REST and the socket, from several servers, so they may come out of order. Who
 * is online is kept from the last one that told it.
 */
function newest(room: Room): Room {
  const known = queryClient.getQueryData<Room>(['room', room.code]);
  if (!known) return room;
  if (known.version > room.version) return known;
  const wasOnline = new Map(known.players.map(({ userId, online }) => [userId, online]));
  return {
    ...room,
    players: room.players.map((player) => ({
      ...player,
      online: player.online ?? wasOnline.get(player.userId),
    })),
  };
}

/** Keeps a snapshot of the room the player is in, so its page opens at once and stays current. */
export function rememberEntered(room: Room): void {
  rememberRemoved(null);
  const current = newest(room);
  queryClient.setQueryData(myRoomQuery.queryKey, current);
  queryClient.setQueryData(roomQuery(room.code).queryKey, current);
}

/** A player of the room came online or went offline. This does not raise the room's version. */
export function setOnline({ userId, online }: { userId: string; online: boolean }): void {
  const code = queryClient.getQueryData(myRoomQuery.queryKey)?.code;
  const room = code && queryClient.getQueryData(roomQuery(code).queryKey);
  if (!room) return;
  rememberEntered({
    ...room,
    players: room.players.map((player) =>
      player.userId === userId ? { ...player, online } : player,
    ),
  });
}

export function rememberLeft(): void {
  queryClient.setQueryData(myRoomQuery.queryKey, null);
  clearChat();
  closeResults();
}
