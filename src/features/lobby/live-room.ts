import { z } from 'zod';

import { ApiError } from '../../shared/api/api-error.ts';
import { queryClient } from '../../shared/query-client.ts';
import { useSession } from '../../shared/session/session.ts';
import { onConnected, onServerEvent, sendEvent } from '../../shared/socket/game-socket.ts';
import { chatHistoryBody, chatMessageBody } from '../chat/chat-api.ts';
import { addMessages, clearChat, clearMessages, rememberNames } from '../chat/chat-store.ts';
import { clearGame, forgetGame, rememberMissedEnd, useGame } from '../game/game-store.ts';
import { rememberRemoved } from './removed.ts';
import { myRoomQuery, rememberEntered, rememberLeft, setOnline } from './room-queries.ts';
import { roomBody } from './rooms-api.ts';

/** The player is in no room, and the rooms seen before may have changed. */
function forgetRoom(): void {
  rememberLeft();
  void queryClient.invalidateQueries({ queryKey: ['room'] });
}

/** Asks for what happened during a break. The answer comes as `room:state` and `chat:history`. */
async function syncRoom(): Promise<void> {
  const wasPlaying = useGame.getState().game !== null;
  try {
    await sendEvent('room:sync');
    if (wasPlaying) rememberMissedEnd();
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_IN_ROOM') return forgetRoom();
    // Another break: the next connection asks again. Anything else: the page asks over REST.
    void queryClient.invalidateQueries({ queryKey: myRoomQuery.queryKey });
    void queryClient.invalidateQueries({ queryKey: ['room'] });
  }
}

/** Keeps the player's room and its chat as the server sees them. Returns how to stop. */
export function followRoom(): () => void {
  const stops = [
    onConnected(() => void syncRoom()),
    onServerEvent('room:state', roomBody, (room) => {
      rememberEntered(room);
      rememberNames(room.players);
      // The game is over. By the newest snapshot, not by one that is late.
      if (queryClient.getQueryData(myRoomQuery.queryKey)?.status !== 'lobby') return;
      // The chat of the lobby starts anew after a game.
      if (useGame.getState().game) clearMessages();
      forgetGame();
    }),
    onServerEvent(
      'room:presence',
      z.object({ userId: z.string(), online: z.boolean() }),
      setOnline,
    ),
    onServerEvent('room:kicked', z.object({ code: z.string() }), ({ code }) => {
      rememberRemoved(code);
      forgetRoom();
    }),
    onServerEvent('chat:history', chatHistoryBody, ({ code, messages }) =>
      addMessages(code, messages),
    ),
    onServerEvent('chat:message', chatMessageBody, (message) =>
      addMessages(message.code, [message]),
    ),
    // The next player on this page must not see what concerns this one.
    useSession.subscribe(({ status }) => {
      if (status !== 'guest') return;
      clearChat();
      clearGame();
      rememberRemoved(null);
    }),
  ];
  return () => stops.forEach((stop) => stop());
}
