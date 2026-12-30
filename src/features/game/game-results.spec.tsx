import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startSession } from '../../shared/session/session.ts';
import { keepConnected } from '../../shared/socket/game-socket.ts';
import { fakeSocket } from '../../test/fake-socket.ts';
import { open } from '../../test/open.tsx';
import { answer } from '../../test/server.ts';
import { clearChat } from '../chat/chat-store.ts';
import { followRoom } from '../lobby/live-room.ts';
import { clearGame } from './game-store.ts';
import { followGame } from './live-game.ts';

vi.mock('socket.io-client', async () => {
  const { fakeSocket: socket } = await import('../../test/fake-socket.ts');
  return { io: (_: string, options: Parameters<typeof socket.init>[0]) => socket.init(options) };
});

const CODE = 'K7P2QX9M';
const STARTED = Date.parse('2026-12-30T10:00:00Z');
const at = (seconds: number) => new Date(STARTED + seconds * 1000).toISOString();
const titles = { en: 'Travel', ru: 'Travel', uk: 'Travel' };
const nicknames = { u1: 'Marta', u2: 'Oksana', u3: 'Vetal', u4: 'Kit' };
const players = Object.entries(nicknames).map(([userId, nickname], index) => ({
  userId,
  nickname,
  teamNo: (index % 2) + 1,
  online: true,
}));
const room = {
  code: CODE,
  language: 'en',
  theme: { id: 7, titles },
  roundSeconds: 60,
  targetScore: 30,
  status: 'playing',
  hostId: 'u2',
  rules: { guessPoints: 1, skipLimit: 3, skipPenalty: 1, streakLength: 5, streakBonus: 1 },
  version: 5,
  players,
};

/** The player is Marta (u1) of team 1, with Vetal (u3). */
const game = (version: number, explainerId: string, status: 'ready' | 'active', number = 1) => ({
  code: CODE,
  version,
  status: 'active',
  startedAt: at(0),
  teams: [
    { teamNo: 1, score: 0 },
    { teamNo: 2, score: 0 },
  ],
  players,
  round: {
    number,
    teamNo: players.find(({ userId }) => userId === explainerId)!.teamNo,
    explainerId,
    status,
    endsAt: status === 'active' ? at(60) : null,
    remainingMs: null,
    skipsUsed: 0,
  },
  serverTime: at(10),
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
  receive('room:state', room);
  fakeSocket.sent.length = 0;
});

afterEach(() => {
  stops.forEach((stop) => stop());
  clearGame();
  clearChat();
});

const receive = (event: string, payload: object) => act(() => fakeSocket.receive(event, payload));
const openGame = async (state: object) => {
  open(`/room/${CODE}`);
  await screen.findByText('Opening the game…');
  receive('game:state', state);
  await screen.findByRole('region', { name: 'Score' });
};
const ended = (more: object = {}) => ({
  code: CODE,
  number: 1,
  reason: 'timeUp',
  teamNo: 1,
  explainerId: 'u3',
  words: [
    { text: 'Anchor', result: 'guessed' },
    { text: 'Suitcase', result: 'skipped' },
    { text: 'Lighthouse', result: 'guessed' },
    { text: 'Balloon', result: 'expired' },
  ],
  points: 1,
  ...more,
});
const scored = (state: ReturnType<typeof game>, one: number, two = 0) => ({
  ...state,
  teams: [
    { teamNo: 1, score: one },
    { teamNo: 2, score: two },
  ],
});
/** A painted text is on the page twice: to be seen and to be read aloud. */
const painted = (text: string) => screen.getAllByText(text)[0];
const goOn = () => userEvent.click(screen.getByRole('button', { name: 'Continue' }));
const words = () => screen.getAllByRole('listitem').map((item) => item.textContent);

describe('the summary of a round', () => {
  it('tells every word and who is next, until the player goes on', async () => {
    await openGame(scored(game(1, 'u3', 'active'), 18));
    receive('round:ended', ended());
    receive('game:state', scored(game(2, 'u2', 'ready', 2), 18));

    expect(screen.getByRole('heading', { name: 'Round 1 is over' })).toBeVisible();
    expect(screen.getByText('Vetal explained')).toBeVisible();
    expect(painted('+1 point')).toBeInTheDocument();
    expect(screen.getByText('Team 1: was 17, now 18')).toBeVisible();
    expect(words()).toEqual([
      'AnchorGuessed, +1',
      'SuitcaseSkipped, −1',
      'LighthouseGuessed, +1',
      'BalloonNot in time',
    ]);
    expect(screen.getByText('Team 2 is next, Oksana explains.')).toBeVisible();

    await goOn();
    expect(screen.getByRole('heading', { name: 'Round 2' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeVisible();
  });

  it('gives way to the next round, and does not come back', async () => {
    await openGame(game(1, 'u3', 'active'));
    receive('round:ended', ended());
    receive('game:state', game(2, 'u2', 'ready', 2));
    receive('game:state', game(3, 'u2', 'active', 2));
    expect(screen.getByRole('heading', { name: 'Round 2' })).toBeVisible();
    receive('game:state', game(4, 'u1', 'ready', 3));
    expect(screen.getByRole('heading', { name: 'Round 3' })).toBeVisible();
    // One that is late.
    receive('game:state', game(5, 'u1', 'active', 3));
    receive('round:ended', ended());
    expect(screen.getByRole('heading', { name: 'Round 3' })).toBeVisible();
  });

  it('keeps what the player was writing', async () => {
    await openGame(game(1, 'u3', 'active'));
    await userEvent.type(screen.getByRole('textbox'), 'balloo');
    receive('round:ended', ended());
    receive('game:state', game(2, 'u1', 'ready', 2));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('Your team is next, and you explain.')).toBeVisible();
    await goOn();
    expect(screen.getByRole('textbox')).toHaveValue('balloo');
  });

  it('tells of a round without its explainer', async () => {
    await openGame(game(1, 'u3', 'ready'));
    receive('round:ended', ended({ reason: 'explainerGone', words: [], points: 0 }));
    expect(screen.getByText('Vetal was gone, so the round ended early')).toBeVisible();
    expect(screen.getByText('No word was shown.')).toBeVisible();
    expect(painted('0 points')).toBeInTheDocument();
  });
});
