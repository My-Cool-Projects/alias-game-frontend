import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startSession } from '../../shared/session/session.ts';
import { keepConnected } from '../../shared/socket/game-socket.ts';
import { fakeSocket } from '../../test/fake-socket.ts';
import { open } from '../../test/open.tsx';
import { answer } from '../../test/server.ts';
import { followRoom } from '../lobby/live-room.ts';
import { clearGame, useGame } from './game-store.ts';
import { followGame } from './live-game.ts';

vi.mock('socket.io-client', async () => {
  const { fakeSocket: socket } = await import('../../test/fake-socket.ts');
  return { io: (_: string, options: Parameters<typeof socket.init>[0]) => socket.init(options) };
});

const CODE = 'K7P2QX9M';
const titles = { en: 'Travel', ru: 'Travel', uk: 'Travel' };
const nicknames = { u1: 'Marta', u2: 'Oksana', u3: 'Vetal', u4: 'Kit' };
const teamOf = (userId: string) => (userId === 'u1' || userId === 'u3' ? 1 : 2);
const room = {
  code: CODE,
  language: 'en',
  theme: { id: 7, titles },
  roundSeconds: 60,
  targetScore: 30,
  status: 'playing',
  hostId: 'u1',
  version: 5,
  players: Object.entries(nicknames).map(([userId, nickname]) => ({
    userId,
    nickname,
    teamNo: teamOf(userId),
    online: true,
  })),
};

/** The clock of the server; the one of the player is wrong by an hour. */
const serverNow = () => Date.now() + 3_600_000;
const iso = (ms: number) => new Date(ms).toISOString();
const STARTED_AT = iso(Date.now());

interface RoundOptions {
  explainerId?: string;
  status?: 'ready' | 'active' | 'paused';
  msLeft?: number;
  skipsUsed?: number;
  number?: number;
}
const round = ({
  explainerId = 'u1',
  status = 'ready',
  msLeft = 42_000,
  skipsUsed = 0,
  number = 1,
}: RoundOptions = {}) => ({
  number,
  teamNo: teamOf(explainerId),
  explainerId,
  status,
  startedAt: status === 'ready' ? null : iso(serverNow()),
  endsAt: status === 'active' ? iso(serverNow() + msLeft) : null,
  remainingMs: status === 'paused' ? msLeft : null,
  explainerAwayUntil: null,
  skipsUsed,
});
const game = (version: number, options: RoundOptions = {}, more: object = {}) => ({
  code: CODE,
  version,
  status: options.status === 'paused' ? 'paused' : 'active',
  pausedUntil: null,
  winnerTeam: null,
  startedAt: STARTED_AT,
  finishedAt: null,
  teams: [
    { teamNo: 1, score: 16 },
    { teamNo: 2, score: 21 },
  ],
  players: room.players.map(({ userId, teamNo }) => ({ userId, teamNo, left: false })),
  round: round(options),
  serverTime: iso(serverNow()),
  ...more,
});
let stops: (() => void)[];

beforeEach(() => {
  fakeSocket.reset();
  const me = { id: 'u1', email: 'a@b.cd', nickname: 'Marta', role: 'player', uiLocale: 'en' };
  answer('get', '/me', 200, me);
  answer('get', '/me/room', 200, room);
  answer('get', `/rooms/${CODE}`, 200, room);
  stops = [followRoom(), followGame(), keepConnected()];
  startSession('token');
  fakeSocket.accept();
  fakeSocket.sent.length = 0;
});

afterEach(() => {
  stops.forEach((stop) => stop());
  clearGame();
});

const receive = (event: string, payload: object) => act(() => fakeSocket.receive(event, payload));
const openGame = async (state: object) => {
  open(`/room/${CODE}`);
  await screen.findByText('Opening the game…');
  receive('game:state', state);
  await screen.findByRole('region', { name: 'Score' });
};
const scores = () =>
  within(screen.getByRole('region', { name: 'Score' }))
    .getAllByRole('heading')
    .map((heading) => heading.closest('div')?.parentElement?.textContent);

describe('the turn', () => {
  it('is of the explainer, who starts the round', async () => {
    await openGame(game(1));
    expect(scores()).toEqual(['16Team 1Your turn', '21Team 2Waiting for their turn']);
    expect(screen.getByRole('timer')).toHaveTextContent('1:00');

    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(fakeSocket.sent).toEqual([{ event: 'round:start', payload: { code: CODE } }]);
  });

  it('says why the round did not start', async () => {
    await openGame(game(1));
    fakeSocket.answer = () => ({ ok: false, code: 'GAME_PAUSED' });
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(await screen.findByText('The game is paused')).toBeVisible();
  });

  it.each([
    ['u3', 'Vetal is about to start. Your team guesses.', 'Your turn', 'Waiting for their turn'],
    ['u2', 'Oksana is about to start. The other team guesses.', 'Your team', 'Oksana explains'],
  ])('is announced to the others (%s)', async (explainerId, text, first, second) => {
    await openGame(game(1, { explainerId }));
    expect(screen.getByText(text)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
    expect(scores()).toEqual([`16Team 1${first}`, `21Team 2${second}`]);
  });

  it('lets a player leave the game before the round, but not during it', async () => {
    await openGame(game(1));
    expect(screen.getByRole('button', { name: 'Leave the game' })).toBeVisible();
    receive('game:state', game(2, { status: 'active' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Leave the game' })).toBeNull(),
    );
  });
});

describe('the timer', () => {
  it('goes by the clock of the server', async () => {
    await openGame(game(1, { status: 'active', msLeft: 42_000 }));
    expect(screen.getByRole('timer')).toHaveTextContent('0:42');
    await waitFor(() => expect(screen.getByRole('timer')).toHaveTextContent('0:41'), {
      timeout: 2000,
    });
  });

  it('believes the message that came fastest', () => {
    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now);
    receive('round:started', { serverTime: iso(now + 900) });
    receive('round:started', { serverTime: iso(now + 200) });
    expect(useGame.getState().clockOffset).toBe(900);
    vi.restoreAllMocks();
  });

  it('stays at zero until the server ends the round', async () => {
    await openGame(game(1, { status: 'active', msLeft: -500 }));
    expect(screen.getByRole('timer')).toHaveTextContent('0:00');
  });

  it('stands still in a pause', async () => {
    await openGame(game(1, { status: 'paused', msLeft: 30_000 }));
    expect(screen.getByRole('timer')).toHaveTextContent('0:30');
    expect(screen.getByText(/The game goes on when each team/)).toBeVisible();
  });
});

describe('the snapshots', () => {
  it('that are older than the shown one are dropped', async () => {
    await openGame(game(5, { number: 3 }));
    receive('game:state', game(4, { number: 2 }));
    await act(async () => {});
    expect(screen.getByRole('heading', { level: 1, name: 'Round 3' })).toBeVisible();
  });

  it('of a new game win over those of the last one, whatever the version', async () => {
    await openGame(game(50, { number: 9, status: 'active' }));
    receive('game:state', game(1, {}, { startedAt: iso(Date.parse(STARTED_AT) + 60_000) }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Round 1' })).toBeVisible();
    receive('game:state', game(51, { number: 9 }));
    await act(async () => {});
    expect(screen.getByRole('heading', { level: 1, name: 'Round 1' })).toBeVisible();
  });

  it('are forgotten when the room is back in the lobby', async () => {
    await openGame(game(5));
    // A late one, of the time before the start.
    receive('room:state', { ...room, version: 4, status: 'lobby' });
    expect(useGame.getState().game).not.toBeNull();
    answer('get', '/themes', 200, []);
    receive('room:state', { ...room, version: 6, status: 'lobby' });
    expect(await screen.findByRole('heading', { level: 1, name: CODE })).toBeVisible();
    expect(useGame.getState().game).toBeNull();
  });
});
