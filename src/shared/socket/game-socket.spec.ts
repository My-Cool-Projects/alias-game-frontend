import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { fakeSocket } from '../../test/fake-socket.ts';
import { answer, refuse } from '../../test/server.ts';
import { endSession, startSession, useSession } from '../session/session.ts';
import { useConnection } from './connection.ts';
import { keepConnected, onServerEvent, sendEvent } from './game-socket.ts';

vi.mock('socket.io-client', async () => {
  const { fakeSocket: socket } = await import('../../test/fake-socket.ts');
  return { io: (_: string, options: Parameters<typeof socket.init>[0]) => socket.init(options) };
});

const status = () => useConnection.getState().status;

let stop: () => void;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  vi.spyOn(Math, 'random').mockReturnValue(0.5); // no jitter
  fakeSocket.reset();
  stop = keepConnected();
});

afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const signIn = () => {
  startSession('first');
  fakeSocket.accept();
};

describe('the connection', () => {
  it('lasts as long as the player is signed in', () => {
    expect(fakeSocket.connect).not.toHaveBeenCalled();
    signIn();
    expect(fakeSocket.handshakes).toEqual([
      { token: 'first', protocolVersion: 1, clientVersion: expect.stringMatching(/^web \d/) },
    ]);
    expect(status()).toBe('online');

    endSession();
    expect(fakeSocket.connected).toBe(false);
    expect(status()).toBe('idle');
  });

  it('stays the same when the access token is renewed', () => {
    signIn();
    startSession('second');
    expect(fakeSocket.connect).toHaveBeenCalledOnce();
  });

  it('is reported lost only when it does not come back at once', () => {
    signIn();
    fakeSocket.break();
    vi.advanceTimersByTime(1_000);
    fakeSocket.accept();
    vi.advanceTimersByTime(5_000);
    expect(status()).toBe('online');

    fakeSocket.break();
    vi.advanceTimersByTime(1_500);
    expect(status()).toBe('lost');
    fakeSocket.accept();
    expect(status()).toBe('online');
  });

  it('leaves the retries after a break to Socket.IO', async () => {
    signIn();
    fakeSocket.break();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fakeSocket.connect).toHaveBeenCalledOnce();
  });

  it('comes back when the server closed it without ending the session', async () => {
    signIn();
    fakeSocket.break('io server disconnect');
    await vi.advanceTimersByTimeAsync(1_000);
    expect(fakeSocket.connect).toHaveBeenCalledTimes(2);
  });
});

describe('a refused handshake', () => {
  it('gets a new token when the old one is refused', async () => {
    answer('post', '/auth/refresh', 200, { accessToken: 'second' });
    startSession('first');
    fakeSocket.refuse('UNAUTHORIZED');
    vi.advanceTimersByTime(0);
    vi.useRealTimers();
    await vi.waitFor(() => expect(fakeSocket.handshakes.at(-1)?.token).toBe('second'));
  });

  it('ends the session when it cannot be renewed', async () => {
    refuse('post', '/auth/refresh', 403, 'ACCOUNT_BLOCKED');
    startSession('first');
    fakeSocket.refuse('UNAUTHORIZED');
    vi.advanceTimersByTime(0);
    vi.useRealTimers();
    await vi.waitFor(() =>
      expect(useSession.getState()).toEqual({ status: 'guest', endedBy: 'blocked' }),
    );
    expect(fakeSocket.connect).toHaveBeenCalledOnce();
  });

  it('is tried less and less often', async () => {
    startSession('first');
    for (const delay of [1_000, 2_000, 4_000, 8_000, 16_000, 30_000, 30_000]) {
      fakeSocket.connect.mockClear();
      fakeSocket.refuse('UNSUPPORTED_PROTOCOL');
      await vi.advanceTimersByTimeAsync(delay - 1);
      expect(fakeSocket.connect).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      expect(fakeSocket.connect).toHaveBeenCalledOnce();
    }
  });

  it('is final for an outdated app', async () => {
    startSession('first');
    fakeSocket.refuse('UPDATE_REQUIRED');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(status()).toBe('outdated');
    expect(fakeSocket.connect).toHaveBeenCalledOnce();
  });

  it('is not tried again after a logout', async () => {
    startSession('first');
    fakeSocket.refuse('UNSUPPORTED_PROTOCOL');
    endSession();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fakeSocket.connect).toHaveBeenCalledOnce();
    expect(status()).toBe('idle');
  });
});

describe('events of the server', () => {
  it.each([
    ['SESSION_REPLACED', 'replaced'],
    ['SESSION_ENDED', null],
  ])('%s ends the session', (code, endedBy) => {
    signIn();
    fakeSocket.receive('session:revoked', { code });
    expect(useSession.getState()).toEqual({ status: 'guest', endedBy });
    expect(fakeSocket.connected).toBe(false);
  });

  it('tells about the maintenance until it ends', () => {
    signIn();
    const isOn = () => useConnection.getState().isMaintenance;
    fakeSocket.receive('server:maintenance', { enabled: true });
    expect(isOn()).toBe(true);
    fakeSocket.receive('server:maintenance', { enabled: false });
    expect(isOn()).toBe(false);

    fakeSocket.receive('server:maintenance', { enabled: true });
    fakeSocket.break();
    fakeSocket.accept();
    // The server repeats it to a new connection only while it is on.
    expect(isOn()).toBe(false);
  });

  it('ignores a payload it does not understand, without logging it', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handle = vi.fn();
    const off = onServerEvent('word:assigned', z.object({ word: z.string() }), handle);
    fakeSocket.receive('word:assigned', { text: 'lighthouse' });
    expect(handle).not.toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain('lighthouse');

    fakeSocket.receive('word:assigned', { word: 'anchor' });
    off();
    fakeSocket.receive('word:assigned', { word: 'anchor' });
    expect(handle).toHaveBeenCalledOnce();
  });
});

describe('sending an event', () => {
  it('resolves when the server takes it', async () => {
    signIn();
    await sendEvent('team:join', { teamNo: 1 });
    expect(fakeSocket.sent).toEqual([{ event: 'team:join', payload: { teamNo: 1 } }]);
  });

  it.each([
    [
      { ok: false, code: 'TEAM_FULL' },
      { code: 'TEAM_FULL', details: [] },
    ],
    [
      { ok: false, code: 'VALIDATION_FAILED', details: [{ field: 'teamNo', code: 'X' }] },
      { code: 'VALIDATION_FAILED', details: [{ field: 'teamNo', code: 'X' }] },
    ],
    [
      { ok: false, code: 'CHAT_RATE_LIMITED', details: { retryAfterMs: 2500 } },
      { code: 'CHAT_RATE_LIMITED', retryAfter: 2.5 },
    ],
    [new Error('operation has timed out'), { code: 'NETWORK_ERROR', status: 0 }],
  ])('throws a refusal as the REST API does: %o', async (ack, error) => {
    signIn();
    fakeSocket.answer = () => ack;
    await expect(sendEvent('team:join')).rejects.toMatchObject(error);
  });

  it('is refused during a break instead of being sent later', async () => {
    signIn();
    fakeSocket.break();
    await expect(sendEvent('chat:message')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    expect(fakeSocket.sent).toEqual([]);
  });

  it('signs out an account that can no longer sign in', async () => {
    signIn();
    fakeSocket.answer = () => ({ ok: false, code: 'MISSING_CREDENTIALS' });
    await expect(sendEvent('room:sync')).rejects.toMatchObject({ code: 'MISSING_CREDENTIALS' });
    expect(useSession.getState().endedBy).toBe('ended');
  });
});
