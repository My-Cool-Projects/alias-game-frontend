import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startSession } from '../../shared/session/session.ts';
import { useConnection } from '../../shared/socket/connection.ts';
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
const message = (id: string, userId: string, text: string, more: object = {}) => ({
  code: CODE,
  id,
  clientId: `client-${id}`,
  userId,
  kind: 'answer',
  text,
  number: 1,
  createdAt: at(Number(id)),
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
const lines = () =>
  within(screen.getByRole('log'))
    .queryAllByRole('listitem')
    .map((item) => item.textContent);

describe('the field', () => {
  it.each([
    ['u1', 'A hint to your team', '0 / 1000'],
    ['u3', 'Your answer', 'up to 5 words'],
  ])('fits the role in a round (%s explains) and is ready to type', async (id, label, limit) => {
    await openGame(game(1, id, 'ready'));
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeVisible();
    receive('game:state', game(2, id, 'active'));
    expect(await screen.findByRole('textbox', { name: label })).toHaveFocus();
    expect(screen.getByText(limit)).toBeVisible();
  });

  it('does not take the focus from another control', async () => {
    await openGame(game(1, 'u3', 'ready'));
    const leave = screen.getByRole('button', { name: 'Leave the game' });
    leave.focus();
    // The pause keeps the button.
    receive('game:state', { ...game(2, 'u3', 'active'), status: 'paused' });
    await act(async () => {});
    expect(screen.getByRole('textbox')).not.toHaveFocus();
  });

  it('is closed in a round of the other team and keeps what was written', async () => {
    await openGame(game(1, 'u2', 'ready'));
    await userEvent.type(screen.getByRole('textbox'), 'Good luck');
    receive('game:state', game(2, 'u2', 'active'));
    expect(await screen.findByText(/You can write after the round/)).toBeVisible();
    expect(screen.queryByRole('textbox')).toBeNull();
    receive('game:state', game(3, 'u1', 'ready', 2));
    expect(await screen.findByRole('textbox')).toHaveValue('Good luck');
  });

  it('does not send an answer the server would refuse', async () => {
    await openGame(game(1, 'u3', 'active'));
    await userEvent.type(screen.getByRole('textbox'), 'one two three four five six{Enter}');
    expect(await screen.findByText('No more than 5 words in an answer')).toBeVisible();
    expect(fakeSocket.sent).toEqual([]);
    await userEvent.type(screen.getByRole('textbox'), '{Backspace>4/}{Enter}');
    await waitFor(() => expect(fakeSocket.sent).toHaveLength(1));
  });

  it('checks what was written before the round too', async () => {
    await openGame(game(1, 'u3', 'ready'));
    await userEvent.type(screen.getByRole('textbox'), 'a'.repeat(65));
    receive('game:state', game(2, 'u3', 'active'));
    await userEvent.type(await screen.findByRole('textbox', { name: 'Your answer' }), '{Enter}');
    expect(await screen.findByText('No more than 64 characters in an answer')).toBeVisible();
    expect(fakeSocket.sent).toEqual([]);
  });

  it('sends nothing while the connection is lost, and keeps what is written', async () => {
    await openGame(game(1, 'u3', 'active'));
    act(() => useConnection.setState({ status: 'lost' }));
    await userEvent.type(screen.getByRole('textbox'), 'anchor{Enter}');
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute('aria-disabled', 'true');
    expect(fakeSocket.sent).toEqual([]);
    act(() => useConnection.setState({ status: 'online' }));
    await userEvent.type(screen.getByRole('textbox'), '{Enter}');
    expect(fakeSocket.sent).toHaveLength(1);
    expect(fakeSocket.sent[0]).toMatchObject({ payload: { text: 'anchor' } });
  });

  it('is cleared when the message comes back though its answer was lost', async () => {
    await openGame(game(1, 'u3', 'active'));
    fakeSocket.answer = () => new Error('operation has timed out');
    await userEvent.type(screen.getByRole('textbox'), 'anchor{Enter}');
    expect(await screen.findByText(/No connection to the server/)).toBeVisible();
    const { clientId } = fakeSocket.sent[0]!.payload as { clientId: string };
    receive('chat:history', { code: CODE, messages: [message('1', 'u1', 'anchor', { clientId })] });
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''));
    expect(screen.queryByText(/No connection to the server/)).toBeNull();
    expect(lines()).toEqual(['Marta: anchor']);
  });
});

describe('a right answer', () => {
  const guess = (text: string, guessedBy: string, number = 1) =>
    receive('word:guessed', { code: CODE, number, text, guessedBy });
  const words = () =>
    within(screen.getByRole('list', { name: 'Guessed in the round' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent);

  it('is marked in the chat, and only it', async () => {
    await openGame(game(1, 'u1', 'active'));
    receive('chat:message', message('1', 'u1', 'on a ship', { kind: 'explanation' }));
    receive('chat:message', message('2', 'u3', 'mast'));
    receive('chat:message', message('3', 'u3', 'anchor!'));
    guess('Anchor', 'u3');
    receive('chat:message', message('4', 'u3', 'sail'));
    const all = ['Marta: on a ship', 'Vetal: mast', 'Vetal: anchor! +1', 'Vetal: sail'];
    expect(lines()).toEqual(all);
    // The history of a new connection does not know the mark.
    receive('chat:history', { code: CODE, messages: [message('3', 'u3', 'anchor!')] });
    expect(lines()).toEqual(all);
  });

  it('joins the words of the round, the newest first', async () => {
    await openGame(game(1, 'u1', 'active'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Round 1');
    guess('Anchor', 'u3');
    guess('Lighthouse', 'u3');
    expect(words()).toEqual(['Lighthouse', 'Anchor']);
    receive('game:state', game(2, 'u2', 'ready', 2));
    expect(await screen.findByRole('heading', { name: 'Round 2' })).toBeVisible();
    receive('game:state', game(3, 'u2', 'active', 2));
    guess('Ticket', 'u4', 2);
    expect(words()).toEqual(['Ticket']);
  });

  const withWords = (version: number, ...texts: string[]) => {
    const state = game(version, 'u1', 'active');
    const guessedWords = texts.map((text) => ({ text, guessedBy: 'u3' }));
    return { ...state, round: { ...state.round, guessedWords } };
  };

  it('is back after a reload, with its mark', async () => {
    const messages = [
      message('1', 'u3', 'mast'),
      message('2', 'u4', 'anchor'),
      message('3', 'u3', ' «ANCHOR!»'),
      message('4', 'u3', 'light-house'),
      message('5', 'u3', 'lighthouse'),
    ];
    receive('chat:history', { code: CODE, messages });
    await openGame(withWords(3, 'Anchor', 'Lighthouse'));
    expect(words()).toEqual(['Lighthouse', 'Anchor']);
    expect(lines().filter((line) => line?.endsWith('+1'))).toEqual([
      'Vetal:  «ANCHOR!» +1',
      'Vetal: lighthouse +1',
    ]);
  });

  it('is told twice but shown once, and those missed in a break come in their order', async () => {
    await openGame(withWords(1));
    receive('chat:message', message('1', 'u3', 'ticket'));
    guess('Ticket', 'u3');
    receive('game:state', withWords(3, 'Anchor', 'Ticket'));
    guess('Ticket', 'u3');
    expect(words()).toEqual(['Ticket', 'Anchor']);
    // Written once more, it is a wrong answer.
    receive('chat:message', message('2', 'u3', 'ticket'));
    receive('game:state', withWords(4, 'Anchor', 'Ticket'));
    expect(lines()).toEqual(['Vetal: ticket +1', 'Vetal: ticket']);
  });

  it('is forgotten in a new game', async () => {
    await openGame(game(1, 'u1', 'active'));
    guess('Anchor', 'u3');
    receive('game:state', { ...game(1, 'u1', 'active'), startedAt: at(500) });
    expect(await screen.findByRole('heading', { name: 'Round 1' })).toBeVisible();
  });
});

it('drops a refusal when the role changes', async () => {
  await openGame(game(1, 'u3', 'active'));
  await userEvent.type(screen.getByRole('textbox'), 'one two three four five six{Enter}');
  expect(await screen.findByText('No more than 5 words in an answer')).toBeVisible();
  receive('game:state', game(2, 'u2', 'ready', 2));
  await waitFor(() => expect(screen.queryByText('No more than 5 words in an answer')).toBeNull());
  expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue(
    'one two three four five six',
  );
});
