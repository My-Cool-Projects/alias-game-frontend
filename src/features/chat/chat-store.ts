import { create } from 'zustand';

import type { ChatMessage } from './chat-api.ts';

interface ChatState {
  /** The room the messages belong to. */
  code: string | null;
  /** In the order of the server. */
  messages: ChatMessage[];
  /** Ids of the answers that named the word. */
  guessed: string[];
  /** Nicknames by user id, also of players who left: messages only have the id. */
  names: Record<string, string>;
}

const EMPTY: ChatState = { code: null, messages: [], guessed: [], names: {} };

export const useChat = create<ChatState>()(() => EMPTY);

const byId = (a: ChatMessage, b: ChatMessage) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1);

/** Adds messages of the history or new ones. The two overlap and may come in any order. */
export function addMessages(code: string, added: ChatMessage[]): void {
  useChat.setState((state) => {
    const known = state.code === code ? state.messages : [];
    const all = new Map([...known, ...added].map((message) => [message.id, message]));
    return { code, messages: [...all.values()].sort(byId) };
  });
}

/** Letters and digits only. The server decided already: this only finds the answer it meant. */
const bare = (text: string) =>
  text
    .normalize()
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]/gu, '');

/**
 * Marks the answer that named the word. Told again (a snapshot repeats the words of its round), a
 * word changes nothing: its player may have written it once more since.
 */
export function markGuessed(word: { number: number; text: string; guessedBy: string }): void {
  useChat.setState(({ messages, guessed }) => {
    const answers = messages.filter(
      ({ kind, userId, number, text }) =>
        kind === 'answer' &&
        userId === word.guessedBy &&
        number === word.number &&
        bare(text) === bare(word.text),
    );
    const right = answers.at(-1);
    if (!right || answers.some(({ id }) => guessed.includes(id))) return {};
    return { guessed: [...guessed, right.id] };
  });
}

export function rememberNames(players: { userId: string; nickname: string }[]): void {
  const seen = Object.fromEntries(players.map(({ userId, nickname }) => [userId, nickname]));
  useChat.setState(({ names }) => ({ names: { ...names, ...seen } }));
}

/** The names stay: the same players go on. */
export const clearMessages = () => useChat.setState({ messages: [], guessed: [] });

export const clearChat = () => useChat.setState(EMPTY);
