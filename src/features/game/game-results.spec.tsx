import { act, screen, within } from '@testing-library/react';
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
  left: false,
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
  pausedUntil: null,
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
    explainerAwayUntil: null,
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
const lobby = { ...room, status: 'lobby', version: 6 };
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
const gameEnded = (more: object = {}) => ({
  code: CODE,
  reason: 'score',
  winnerTeam: 1,
  teams: [
    { teamNo: 1, score: 31 },
    { teamNo: 2, score: 27 },
  ],
  ...more,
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

describe('the end of a game', () => {
  const endGame = (more?: object) => {
    receive('game:ended', gameEnded(more));
    receive('room:state', lobby);
  };

  it('comes after the summary of the last round and leads to a fresh lobby', async () => {
    await openGame(scored(game(1, 'u3', 'active'), 31, 27));
    const said = { code: CODE, clientId: 'c', userId: 'u3', number: 1, createdAt: at(1) };
    receive('chat:message', { ...said, id: '1', kind: 'answer', text: 'mast' });
    receive('round:ended', ended());
    endGame();
    receive('chat:message', { ...said, id: '2', kind: 'lobby', number: null, text: 'good game' });

    expect(screen.getByText('This was the last round.')).toBeVisible();
    await goOn();
    expect(painted('Victory!')).toBeInTheDocument();
    expect(screen.getByText('31 : 27')).toBeVisible();
    expect(screen.getByText('Team 1 won: Marta, Vetal')).toBeVisible();
    expect(screen.getByRole('link', { name: 'My statistics' })).toHaveAttribute('href', '/profile');

    await userEvent.click(screen.getByRole('button', { name: 'Back to the lobby' }));
    const log = await screen.findByRole('log');
    expect(
      within(log)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Vetal: good game']);
  });

  it.each([
    [{ winnerTeam: 2 }, 'Defeat', 'Team 2 won: Oksana, Kit'],
    [{ reason: 'noWords', winnerTeam: null }, 'Draw!', 'The teams have the same score.'],
    [{ reason: 'abandoned', winnerTeam: null }, 'No winner', /fewer than 2 players online/],
    [{ reason: 'interrupted', winnerTeam: null }, 'No winner', /server was down/],
  ])('is told for %j', async (more, title, text) => {
    await openGame(game(1, 'u3', 'active'));
    endGame(more);
    expect(painted(title)).toBeInTheDocument();
    expect(screen.getByText(text)).toBeVisible();
  });

  it('drops the open summary of an earlier round when the game is cut short', async () => {
    await openGame(game(1, 'u3', 'active'));
    receive('round:ended', ended());
    receive('game:state', game(2, 'u2', 'ready', 2));
    endGame({ reason: 'abandoned', winnerTeam: null });
    expect(screen.getByRole('heading', { name: 'The game is over' })).toBeVisible();
  });

  it('gives way to a new game, not to a late snapshot of the old one', async () => {
    await openGame(game(1, 'u3', 'active'));
    endGame();
    receive('game:state', game(9, 'u3', 'active'));
    expect(screen.getByRole('heading', { name: 'The game is over' })).toBeVisible();
    receive('room:state', { ...room, version: 7 });
    receive('game:state', { ...game(1, 'u3', 'ready'), startedAt: at(900) });
    expect(screen.getByRole('heading', { name: 'Round 1' })).toBeVisible();
  });

  it('is told as well when the room says first that it is a lobby', async () => {
    await openGame(scored(game(1, 'u3', 'active'), 31, 27));
    receive('room:state', lobby);
    receive('chat:message', {
      ...{ code: CODE, clientId: 'c', userId: 'u3', number: 1, createdAt: at(1) },
      ...{ id: '1', kind: 'answer', text: 'anchor' },
    });
    receive('round:ended', ended());
    receive('game:ended', gameEnded());
    expect(await screen.findByRole('heading', { name: 'Round 1 is over' })).toBeVisible();
    await goOn();
    expect(screen.getByText('Team 1 won: Marta, Vetal')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Back to the lobby' }));
    expect(within(await screen.findByRole('log')).queryAllByRole('listitem')).toEqual([]);
  });

  it('missed during a break, it leads to the lobby, which says so', async () => {
    await openGame(game(1, 'u3', 'active'));
    receive('round:ended', ended());
    act(() => fakeSocket.break());
    // The server tells how the room is before it acknowledges.
    fakeSocket.answer = (event) => {
      if (event === 'room:sync') fakeSocket.receive('room:state', lobby);
      return { ok: true };
    };
    act(() => fakeSocket.accept());
    expect(await screen.findByText('The game ended while you were offline.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
  });
});
