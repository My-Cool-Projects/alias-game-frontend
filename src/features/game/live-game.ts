import { onConnected, onServerEvent } from '../../shared/socket/game-socket.ts';
import { clearMessages, markGuessed } from '../chat/chat-store.ts';
import {
  gameBody,
  gameEndedBody,
  roundEndedBody,
  roundStartedBody,
  wordBody,
  wordGuessedBody,
} from './game-api.ts';
import {
  forgetServerTime,
  guessedIn,
  rememberEnded,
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
    onServerEvent('game:ended', gameEndedBody, (ended) => {
      rememberEnded(ended);
      // The lobby may have been told of first, and the last answers after it.
      clearMessages();
    }),
    onServerEvent('word:assigned', wordBody, rememberWord),
    onServerEvent('word:guessed', wordGuessedBody, (word) => {
      rememberGuessed(word);
      markGuessed(word);
    }),
  ];
  return () => stops.forEach((stop) => stop());
}
