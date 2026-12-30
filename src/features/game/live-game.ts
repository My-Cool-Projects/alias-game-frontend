import { onConnected, onServerEvent } from '../../shared/socket/game-socket.ts';
import { markGuessed } from '../chat/chat-store.ts';
import {
  gameBody,
  roundEndedBody,
  roundStartedBody,
  wordBody,
  wordGuessedBody,
} from './game-api.ts';
import {
  forgetServerTime,
  guessedIn,
  rememberGame,
  rememberGuessed,
  rememberServerTime,
  rememberSummary,
  rememberWord,
} from './game-store.ts';

/** Keeps the running game as the server sees it. Returns how to stop. See also `followRoom`. */
export function followGame(): () => void {
  const stops = [
    onConnected(forgetServerTime),
    onServerEvent('game:state', gameBody, (game) => {
      rememberServerTime(game.serverTime);
      rememberGame(game);
      guessedIn(game).forEach(markGuessed);
    }),
    onServerEvent('round:started', roundStartedBody, ({ serverTime }) =>
      rememberServerTime(serverTime),
    ),
    onServerEvent('round:ended', roundEndedBody, rememberSummary),
    onServerEvent('word:assigned', wordBody, rememberWord),
    onServerEvent('word:guessed', wordGuessedBody, (word) => {
      rememberGuessed(word);
      markGuessed(word);
    }),
  ];
  return () => stops.forEach((stop) => stop());
}
