import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { answer, refuse, server } from '../../test/server.ts';
import { restoreSession, sendAsPlayer, startSession, useSession } from './session.ts';

const HINT = 'alias.signedIn';
const me = { method: 'GET', path: '/me' } as const;

/** GET /me that accepts only one token, like the backend after a refresh. */
function acceptOnly(token: string, code = 'UNAUTHORIZED') {
  server.use(
    http.get('*/api/v1/me', ({ request }) =>
      request.headers.get('Authorization') === `Bearer ${token}`
        ? HttpResponse.json({ ok: true })
        : HttpResponse.json({ statusCode: 401, code, message: '' }, { status: 401 }),
    ),
  );
}

describe('requests of a player', () => {
  it('renews an expired token once for all requests sent together', async () => {
    startSession('old');
    acceptOnly('new');
    const refreshes = answer('post', '/auth/refresh', 200, { accessToken: 'new' });

    const answers = await Promise.all([sendAsPlayer(me), sendAsPlayer(me), sendAsPlayer(me)]);

    expect(answers).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(refreshes).toHaveLength(1);
  });

  it('does not try to renew a session that another device replaced', async () => {
    startSession('old');
    acceptOnly('other', 'SESSION_REPLACED');
    const refreshes = answer('post', '/auth/refresh', 200, { accessToken: 'new' });

    await expect(sendAsPlayer(me)).rejects.toMatchObject({ code: 'SESSION_REPLACED' });

    expect(refreshes).toHaveLength(0);
    expect(useSession.getState()).toEqual({ status: 'guest', endedBy: 'replaced' });
    // The new sign-in may be in another tab of this browser, which needs the mark.
    expect(localStorage.getItem(HINT)).not.toBeNull();
  });

  it('ends the session when the token cannot be renewed', async () => {
    startSession('old');
    acceptOnly('new');
    refuse('post', '/auth/refresh', 401, 'REFRESH_TOKEN_INVALID');

    await expect(sendAsPlayer(me)).rejects.toMatchObject({ code: 'REFRESH_TOKEN_INVALID' });
    expect(useSession.getState()).toEqual({ status: 'guest', endedBy: 'ended' });
  });

  it('keeps the session when the connection is lost', async () => {
    startSession('old');
    acceptOnly('new');
    server.use(http.post('*/api/v1/auth/refresh', () => HttpResponse.error()));

    await expect(sendAsPlayer(me)).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    expect(useSession.getState().status).toBe('player');
  });

  it('never writes the token to the storage', () => {
    startSession('secret-token');
    const stored = Array.from({ length: localStorage.length }, (_, index) =>
      localStorage.getItem(localStorage.key(index)!),
    );
    expect(stored).toEqual(['1']);
  });
});

describe('restoring the session', () => {
  beforeEach(() => useSession.setState({ status: 'unknown', endedBy: null }));

  it('signs the player in again', async () => {
    answer('post', '/auth/refresh', 200, { accessToken: 'new' });
    await Promise.all([restoreSession(), restoreSession()]);
    expect(useSession.getState().status).toBe('player');
  });

  it('ends the session when the cookie is too old', async () => {
    refuse('post', '/auth/refresh', 401, 'REFRESH_TOKEN_INVALID');
    await restoreSession();
    expect(useSession.getState()).toEqual({ status: 'guest', endedBy: 'ended' });
  });

  it('tells once that another device replaced the session', async () => {
    localStorage.setItem(HINT, '1');
    refuse('post', '/auth/refresh', 401, 'SESSION_REPLACED');
    await restoreSession();
    expect(useSession.getState()).toEqual({ status: 'guest', endedBy: 'replaced' });
    // Otherwise every visit would ask again and lead to the login page.
    expect(localStorage.getItem(HINT)).toBeNull();
  });

  it('stays unknown when the server does not answer, so it can be asked again', async () => {
    server.use(
      http.post('*/api/v1/auth/refresh', () => new HttpResponse('Bad gateway', { status: 502 })),
    );
    await expect(restoreSession()).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    expect(useSession.getState().status).toBe('unknown');
  });

  it('waits for a refresh that a reloaded page left behind', async () => {
    localStorage.setItem('alias.refreshing', '1');
    const refreshes = answer('post', '/auth/refresh', 200, { accessToken: 'new' });

    const restored = restoreSession();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(refreshes).toHaveLength(0);

    await restored;
    expect(refreshes).toHaveLength(1);
    expect(localStorage.getItem('alias.refreshing')).toBeNull();
  });

  it('takes the lock shared with other tabs', async () => {
    const request = vi.fn((_name: string, callback: () => Promise<void>) => callback());
    vi.stubGlobal('navigator', { locks: { request } });
    answer('post', '/auth/refresh', 200, { accessToken: 'new' });
    try {
      await restoreSession();
    } finally {
      Reflect.deleteProperty(globalThis, 'navigator');
    }
    expect(request).toHaveBeenCalledWith('alias.refresh', expect.any(Function));
  });
});
