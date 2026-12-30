import { onConnected, onServerEvent } from '../../shared/socket/game-socket.ts';
import { gameBody, roundStartedBody } from './game-api.ts';
import { forgetServerTime, rememberGame, rememberServerTime } from './game-store.ts';

/** Keeps the running game as the server sees it. Returns how to stop. See also `followRoom`. */
export function followGame(): () => void {
  const stops = [
    onConnected(forgetServerTime),
    onServerEvent('game:state', gameBody, (game) => {
      rememberServerTime(game.serverTime);
      rememberGame(game);
    }),
    onServerEvent('round:started', roundStartedBody, ({ serverTime }) =>
      rememberServerTime(serverTime),
    ),
  ];
  return () => stops.forEach((stop) => stop());
}
