import { create } from 'zustand';

import type { GameEnded, GameState, GuessedWord, RoundSummary, SecretWord } from './game-api.ts';

interface GameStore {
  /** The newest snapshot of the running game. */
  game: GameState | null;
  /** The word to explain, for the explainer only. It must not leave the memory of the page. */
  word: SecretWord | null;
  /** The words guessed in this game, oldest first; of rounds before a reload unknown. */
  guessed: GuessedWord[];
  /**
   * The game that ran before the room became a lobby. The room tells that apart from the game, so
   * `round:ended` and `game:ended` may come after it.
   */
  over: GameState | null;
  /** The last round, until the player has read about it or the next one runs. */
  summary: RoundSummary | null;
  /** How the last game ended, until the player goes back to the lobby or a new one starts. */
  ended: (GameEnded & { game: GameState }) | null;
  /** The game ended while the page had no connection, and nobody tells how. */
  isEndMissed: boolean;
  /** How far the server's clock is ahead of the one here, in ms; null until the server tells. */
  clockOffset: number | null;
}

const EMPTY: GameStore = {
  game: null,
  word: null,
  guessed: [],
  over: null,
  summary: null,
  ended: null,
  isEndMissed: false,
  clockOffset: null,
};

export const useGame = create<GameStore>()(() => EMPTY);

const isOlder = (one: GameState, other: GameState) =>
  one.startedAt === other.startedAt ? one.version < other.version : one.startedAt < other.startedAt;

/** A word is guessed once in a game, but told more than once: at once and by every snapshot. */
const join = (words: GuessedWord[], more: GuessedWord[]) => [
  ...words,
  ...more.filter(({ text }) => !words.some((word) => word.text === text)),
];

/** The words guessed in the open round, as its snapshot has them. */
export const guessedIn = ({ code, round }: GameState): GuessedWord[] =>
  round?.guessedWords.map((word) => ({ code, number: round.number, ...word })) ?? [];

const isNextRunning = ({ round }: GameState, { number }: RoundSummary) =>
  round !== null && round.number > number && round.status !== 'ready';

/** Snapshots come from several servers, so they may come out of order. */
export function rememberGame(game: GameState): void {
  useGame.setState(({ game: known, word, guessed, over, summary }) => {
    const isSame = known?.code === game.code && known.startedAt === game.startedAt;
    if (known?.code === game.code && isOlder(game, known)) return {};
    // One that is late: that game is over.
    if (over?.code === game.code && over.startedAt >= game.startedAt) return {};
    // The rounds of a new game are counted from 1 again.
    if (!isSame)
      return {
        game,
        word: null,
        guessed: guessedIn(game),
        over: null,
        summary: null,
        ended: null,
        isEndMissed: false,
      };
    // The snapshot first: it has the words missed during a break, in their order.
    const before = guessed.filter(({ number }) => number !== game.round?.number);
    const now = guessed.filter(({ number }) => number === game.round?.number);
    return {
      game,
      word,
      guessed: [...before, ...join(guessedIn(game), now)],
      summary: summary && isNextRunning(game, summary) ? null : summary,
    };
  });
}

export function rememberWord(word: SecretWord): void {
  useGame.setState(({ word: known }) => {
    const isOld =
      known !== null &&
      (word.number < known.number ||
        (word.number === known.number && word.wordNumber < known.wordNumber));
    return isOld ? {} : { word };
  });
}

export const rememberGuessed = (word: GuessedWord) =>
  useGame.setState(({ guessed }) => ({ guessed: join(guessed, [word]) }));

/** Of the running game, or of the one that has just ended: see `over`. */
export const rememberSummary = (summary: RoundSummary) =>
  useGame.setState(({ game, over }) => {
    const played = game ?? over;
    return played?.code !== summary.code || isNextRunning(played, summary) ? {} : { summary };
  });

export const closeSummary = () => useGame.setState({ summary: null });

export const rememberEnded = (ended: GameEnded) =>
  useGame.setState(({ game, over, summary }) => {
    const played = game ?? over;
    if (played?.code !== ended.code) return {};
    // A game that is cut short may still have the summary of an earlier round open.
    const isLast = summary?.number === played.round?.number;
    return {
      isEndMissed: false,
      ended: { ...ended, game: played },
      summary: isLast ? summary : null,
    };
  });

/** The room is a lobby again. */
export const forgetGame = () =>
  useGame.setState(({ game, over }) => ({
    game: null,
    word: null,
    guessed: [],
    clockOffset: null,
    over: game ?? over,
  }));

/** After a break: the room is as the server sees it now. */
export const rememberMissedEnd = () =>
  useGame.setState(({ game, ended }) => (game || ended ? {} : { isEndMissed: true }));

export const closeResults = () =>
  useGame.setState({ summary: null, ended: null, isEndMissed: false });

/**
 * Every message is late by its way here, which makes the server's clock look behind. The largest
 * offset is of the fastest message, and so the closest to the truth.
 */
export function rememberServerTime(serverTime: number): void {
  const offset = serverTime - Date.now();
  useGame.setState(({ clockOffset }) => ({ clockOffset: Math.max(clockOffset ?? offset, offset) }));
}

/** After a break the clock here may have been set, or the computer may have slept. */
export const forgetServerTime = () => useGame.setState({ clockOffset: null });

export const clearGame = () => useGame.setState(EMPTY);
