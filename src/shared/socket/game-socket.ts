import { io } from 'socket.io-client';
import { z } from 'zod';

import { version } from '../../../package.json';
import { ApiError, fieldErrors } from '../api/api-error.ts';
import { endSession, getAccessToken, replaceAccessToken, useSession } from '../session/session.ts';
import { useConnection } from './connection.ts';

// The contract: docs/socket-events.md of the backend.

const NAMESPACE = '/v1/game';
const PROTOCOL_VERSION = 1;
const ACK_TIMEOUT_MS = 10_000;
/** A shorter break, such as a restart of one server, is not worth a message. */
const LOST_AFTER_MS = 1_500;
const REFUSED_RETRY_MS = { first: 1_000, longest: 30_000 };

/** The token of the latest handshake: when it is refused, this one must be replaced. */
let sentToken: string | null = null;

/** One for the whole app. It is connected while a player is signed in: see `keepConnected`. */
const socket = io(NAMESPACE, {
  autoConnect: false,
  transports: ['websocket'],
  auth: (send) => {
    sentToken = getAccessToken();
    send({ token: sentToken, protocolVersion: PROTOCOL_VERSION, clientVersion: `web ${version}` });
  },
});

let lostTimer: ReturnType<typeof setTimeout> | undefined;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let refusals = 0;

function reportLost(): void {
  lostTimer ??= setTimeout(() => useConnection.setState({ status: 'lost' }), LOST_AFTER_MS);
}

function stopTimers(): void {
  clearTimeout(lostTimer);
  clearTimeout(retryTimer);
  lostTimer = undefined;
}

const isPlayer = () => useSession.getState().status === 'player';

async function connectAgain(withNewToken: boolean): Promise<void> {
  if (withNewToken) {
    // A refusal ends the session. Without an answer the handshake is refused again, and so retried.
    await replaceAccessToken(sentToken).catch(() => {});
  }
  if (isPlayer()) socket.connect();
}

/** After a refusal Socket.IO does not try again by itself, unlike after a lost connection. */
function retryRefused(isUnauthorized: boolean): void {
  // The token lives for 15 minutes, so an old one is usual after a break: replace it at once.
  const isRoutine = isUnauthorized && refusals === 0;
  const delay = Math.min(REFUSED_RETRY_MS.first * 2 ** refusals, REFUSED_RETRY_MS.longest);
  refusals += 1;
  clearTimeout(retryTimer);
  retryTimer = setTimeout(
    () => void connectAgain(isUnauthorized),
    // Spread out, or every client would come back at the same moment after a restart.
    isRoutine ? 0 : delay * (0.5 + Math.random()),
  );
}

socket.on('connect', () => {
  stopTimers();
  refusals = 0;
  // While the maintenance is on, the server says so right after this.
  useConnection.setState({ status: 'online', isMaintenance: false });
});

socket.on('connect_error', (error: Error & { data?: { code?: string } }) => {
  const code = error.data?.code;
  if (code === 'UPDATE_REQUIRED') {
    stopTimers();
    useConnection.setState({ status: 'outdated' });
    return;
  }
  reportLost();
  if (!socket.active) retryRefused(code === 'UNAUTHORIZED');
});

socket.on('disconnect', (reason) => {
  if (reason === 'io client disconnect' || !isPlayer()) return;
  reportLost();
  if (!socket.active) retryRefused(false);
});

/** Listens to an event of the server. Returns how to stop. */
export function onServerEvent<Payload>(
  event: string,
  schema: z.ZodType<Payload>,
  handle: (payload: Payload) => void,
): () => void {
  const listener = (raw: unknown) => {
    const payload = schema.safeParse(raw);
    if (payload.success) handle(payload.data);
    // Without the payload: it may hold the secret word.
    else console.error(`Unexpected payload of ${event}`, payload.error.issues);
  };
  socket.on(event, listener);
  return () => socket.off(event, listener);
}

/** Calls back at every connection, the first one and each after a break. */
export function onConnected(handle: () => void): () => void {
  socket.on('connect', handle);
  return () => socket.off('connect', handle);
}

const ack = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true) }),
  z.object({
    ok: z.literal(false),
    code: z.string(),
    details: z.union([fieldErrors, z.object({ retryAfterMs: z.number() })]).optional(),
  }),
]);

/** Sends an event and waits until the server takes it. A refusal is thrown, as by the REST API. */
export async function sendEvent(event: string, payload?: object): Promise<void> {
  // Socket.IO would keep it and send it after the break, when it may mean something else.
  if (!socket.connected) throw new ApiError(0, 'NETWORK_ERROR');
  let answer: unknown;
  try {
    answer = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, ...(payload ? [payload] : []));
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR');
  }
  const result = ack.parse(answer);
  if (result.ok) return;

  // The account can no longer sign in.
  if (result.code === 'MISSING_CREDENTIALS') endSession('ended');
  const { code, details = [] } = result;
  throw Array.isArray(details)
    ? new ApiError(400, code, { details })
    : new ApiError(429, code, { retryAfter: details.retryAfterMs / 1000 });
}

onServerEvent(
  'session:revoked',
  z.object({ code: z.enum(['SESSION_REPLACED', 'SESSION_ENDED']) }),
  // SESSION_ENDED is mostly a logout, here or in another tab: nothing to explain.
  ({ code }) => endSession(code === 'SESSION_REPLACED' ? 'replaced' : null),
);

onServerEvent('server:maintenance', z.object({ enabled: z.boolean() }), ({ enabled }) => {
  useConnection.setState({ isMaintenance: enabled });
});

/** Connects when a player signs in and disconnects when the session ends. Returns how to stop. */
export function keepConnected(): () => void {
  const follow = () => {
    if (isPlayer()) {
      if (!socket.active) socket.connect();
      return;
    }
    stopTimers();
    refusals = 0;
    socket.disconnect();
    useConnection.setState({ status: 'idle', isMaintenance: false });
  };
  follow();
  const unsubscribe = useSession.subscribe(({ status }, previous) => {
    if (status !== previous.status) follow();
  });
  return () => {
    unsubscribe();
    stopTimers();
    socket.disconnect();
  };
}
