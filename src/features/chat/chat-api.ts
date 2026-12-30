import { z } from 'zod';

import { sendEvent } from '../../shared/socket/game-socket.ts';

// The contract: docs/socket-events.md of the backend, `chat:message` and `chat:history`.

export const MESSAGE_MAX_LENGTH = 1000;
export const ANSWER_MAX_LENGTH = 64;
export const ANSWER_MAX_WORDS = 5;

export const chatMessageBody = z.object({
  code: z.string(),
  /** A number in a string; it goes up. */
  id: z.string().regex(/^\d+$/),
  /** The sender's own id of the message. */
  clientId: z.string(),
  userId: z.string(),
  kind: z.enum(['lobby', 'explanation', 'answer']),
  text: z.string(),
  /** The round of a hint or an answer. */
  number: z.number().nullable(),
});

export const chatHistoryBody = z.object({
  code: z.string(),
  messages: z.array(chatMessageBody),
});

export type ChatMessage = z.infer<typeof chatMessageBody>;

/** Why the server would refuse the answer, as the code of the error; null when it would not. */
export function answerProblem(text: string): string | null {
  if (text.length > ANSWER_MAX_LENGTH) return `MAX_STRING_LENGTH_${ANSWER_MAX_LENGTH}`;
  return text.split(/\s+/).length > ANSWER_MAX_WORDS ? `MAX_WORDS_${ANSWER_MAX_WORDS}` : null;
}

/** Sent again with the same `clientId`, a message is stored and delivered once. */
export const sendMessage = (message: { code: string; clientId: string; text: string }) =>
  sendEvent('chat:message', message);
