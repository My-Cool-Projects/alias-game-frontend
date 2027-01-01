import { z } from 'zod';
import { create } from 'zustand';

import { ApiError } from '../api/api-error.ts';
import { send, type ApiRequest } from '../api/http.ts';

/** Why a session ended other than by logging out here: the player should be told. */
export type SessionEnd = 'replaced' | 'blocked' | 'ended';

interface SessionState {
  /** `unknown`: the player was signed in here, and the server has not confirmed it yet. */
  status: 'unknown' | 'guest' | 'player';
  endedBy: SessionEnd | null;
}

const REFRESH_LOCK = 'alias.refresh';

const accessTokenBody = z.object({ accessToken: z.string() });

/** A yes/no mark in localStorage. Without storage it reads as `fallback`. */
function storedFlag(key: string, fallback: boolean) {
  return {
    read(): boolean {
      try {
        return localStorage.getItem(key) !== null;
      } catch {
        return fallback;
      }
    },
    write(value: boolean): void {
      try {
        if (value) localStorage.setItem(key, '1');
        else localStorage.removeItem(key);
      } catch {
        // See `fallback`.
      }
    },
  };
}

/**
 * Only says that a refresh cookie may exist (scripts cannot see it), so that guests do not ask the
 * server at every visit. It is not a proof of anything.
 */
const signedInHint = storedFlag('alias.signedIn', true);

/** Stays set when a page is closed or reloaded in the middle of a refresh. */
const unfinishedRefresh = storedFlag('alias.refreshing', false);
const UNFINISHED_REFRESH_MS = 1_000;

export const useSession = create<SessionState>()(() => ({
  status: signedInHint.read() ? 'unknown' : 'guest',
  endedBy: null,
}));

/** In memory only: a script injected later must not find it in the storage. */
let accessToken: string | null = null;
let refreshing: Promise<void> | null = null;

export function startSession(token: string): void {
  accessToken = token;
  signedInHint.write(true);
  useSession.setState({ status: 'player', endedBy: null });
}

export function endSession(endedBy: SessionEnd | null = null): void {
  accessToken = null;
  // The new sign-in may be in another tab here, whose cookie this one shares: let a reload ask.
  if (endedBy !== 'replaced') signedInHint.write(false);
  useSession.setState({ status: 'guest', endedBy });
}

/** Returns why the last session ended, once. */
export function takeSessionEnd(): SessionEnd | null {
  const { endedBy } = useSession.getState();
  if (endedBy) useSession.setState({ endedBy: null });
  return endedBy;
}

function endOf(error: ApiError): SessionEnd {
  if (error.code === 'SESSION_REPLACED') return 'replaced';
  if (error.code === 'ACCOUNT_BLOCKED') return 'blocked';
  return 'ended';
}

async function renew(): Promise<void> {
  if (unfinishedRefresh.read()) {
    // The page that sent it is gone, but the answer with the new cookie may still be on its way:
    // sending the old cookie again would end the session.
    await new Promise((resolve) => setTimeout(resolve, UNFINISHED_REFRESH_MS));
  }
  unfinishedRefresh.write(true);
  try {
    const body = await send({ method: 'POST', path: '/auth/refresh', keepalive: true });
    startSession(accessTokenBody.parse(body).accessToken);
  } catch (error) {
    // Anything else (no network, 429, 5xx) says nothing about the session.
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      endSession(endOf(error));
      // The cookie, which all tabs share, is of no use any more, so do not ask at the next visit.
      signedInHint.write(false);
    }
    throw error;
  } finally {
    unfinishedRefresh.write(false);
  }
}

/**
 * Gets a new access token. The server takes two refreshes at once for a stolen token and ends the
 * session, so there is one at a time: in this tab by the shared promise, between tabs, which share
 * the cookie, by the lock.
 */
function refresh(): Promise<void> {
  refreshing ??= (
    'locks' in navigator ? navigator.locks.request(REFRESH_LOCK, renew) : renew()
  ).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/**
 * Finds out whether the player is still signed in. Afterwards the status is `player` or `guest`;
 * it throws when the server could not be asked.
 */
export async function restoreSession(): Promise<void> {
  if (useSession.getState().status !== 'unknown') return;
  try {
    await refresh();
  } catch (error) {
    if (useSession.getState().status === 'unknown') throw error;
  }
}

export const getAccessToken = () => accessToken;

/** Renews the access token, unless another request has replaced this one already. */
export async function replaceAccessToken(refused: string | null): Promise<void> {
  if (accessToken === refused) await refresh();
}

/** Sends a request as the signed-in player, renewing the access token when it has expired. */
export async function sendAsPlayer(request: ApiRequest): Promise<unknown> {
  if (!accessToken) await refresh();
  const usedToken = accessToken;
  try {
    return await send(request, usedToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    if (error.code === 'SESSION_REPLACED' || error.code === 'SESSION_ENDED') {
      endSession(endOf(error));
      throw error;
    }
    await replaceAccessToken(usedToken);
    return await send(request, accessToken);
  }
}
