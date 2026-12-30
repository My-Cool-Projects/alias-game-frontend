import { z } from 'zod';

import { sendEvent } from '../../shared/socket/game-socket.ts';

// The contract: docs/socket-events.md of the backend, `chat:message` and `chat:history`.

export const MESSAGE_MAX_LENGTH = 1000;

export const chatMessageBody = z.object({
  code: z.string(),
  /** A number in a string; it goes up. */
  id: z.string().regex(/^\d+$/),
  userId: z.string(),
  kind: z.enum(['lobby', 'explanation', 'answer']),
  text: z.string(),
});

export const chatHistoryBody = z.object({
  code: z.string(),
  messages: z.array(chatMessageBody),
});

export type ChatMessage = z.infer<typeof chatMessageBody>;

/** Sent again with the same `clientId`, a message is stored and delivered once. */
export const sendMessage = (message: { code: string; clientId: string; text: string }) =>
  sendEvent('chat:message', message);
