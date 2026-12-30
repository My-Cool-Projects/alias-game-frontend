import { z } from 'zod';

import { ApiError } from '../../shared/api/api-error.ts';
import { queryClient } from '../../shared/query-client.ts';
import { onConnected, onServerEvent, sendEvent } from '../../shared/socket/game-socket.ts';
import { myRoomQuery, rememberEntered, rememberLeft } from './room-queries.ts';
import { roomBody } from './rooms-api.ts';

/** The player is in no room, and the rooms seen before may have changed. */
function forgetRoom(): void {
  rememberLeft();
  void queryClient.invalidateQueries({ queryKey: ['room'] });
}

/**
 * Asks for the player's room, which comes as `room:state`: after a break, and after creating one,
 * as the backend lets the sockets follow a player who joins over REST, but not one who creates.
 */
export async function syncRoom(): Promise<void> {
  try {
    await sendEvent('room:sync');
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_IN_ROOM') return forgetRoom();
    // Another break: the next connection asks again. Anything else: the page asks over REST.
    void queryClient.invalidateQueries({ queryKey: myRoomQuery.queryKey });
    void queryClient.invalidateQueries({ queryKey: ['room'] });
  }
}

/** Keeps the player's room as the server sees it. Returns how to stop. */
export function followRoom(): () => void {
  const stops = [
    onConnected(() => void syncRoom()),
    onServerEvent('room:state', roomBody, rememberEntered),
    onServerEvent('room:kicked', z.object({ code: z.string() }), forgetRoom),
  ];
  return () => stops.forEach((stop) => stop());
}
