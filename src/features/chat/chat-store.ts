import { create } from 'zustand';

import type { ChatMessage } from './chat-api.ts';

interface ChatState {
  /** The room the messages belong to. */
  code: string | null;
  /** In the order of the server. */
  messages: ChatMessage[];
  /** Nicknames by user id, also of players who left: messages only have the id. */
  names: Record<string, string>;
}

const EMPTY: ChatState = { code: null, messages: [], names: {} };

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

export function rememberNames(players: { userId: string; nickname: string }[]): void {
  const seen = Object.fromEntries(players.map(({ userId, nickname }) => [userId, nickname]));
  useChat.setState(({ names }) => ({ names: { ...names, ...seen } }));
}

export const clearChat = () => useChat.setState(EMPTY);
