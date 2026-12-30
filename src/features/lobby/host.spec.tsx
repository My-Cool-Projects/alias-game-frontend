import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { endSession, startSession } from '../../shared/session/session.ts';
import { keepConnected } from '../../shared/socket/game-socket.ts';
import { fakeSocket } from '../../test/fake-socket.ts';
import { open } from '../../test/open.tsx';
import { answer } from '../../test/server.ts';
import { followRoom } from './live-room.ts';
import { useRemoved } from './removed.ts';

vi.mock('socket.io-client', async () => {
  const { fakeSocket: socket } = await import('../../test/fake-socket.ts');
  return { io: (_: string, options: Parameters<typeof socket.init>[0]) => socket.init(options) };
});

const CODE = 'K7P2QX9M';
const player = (userId: string, nickname: string, teamNo: 1 | 2 | null) => ({
  userId,
  nickname,
  teamNo,
  online: true,
});
const titles = (en: string) => ({ en, ru: en, uk: en });
const themes = [
  { id: 7, titles: titles('Travel'), words: { en: 9, ru: 0, uk: 0 } },
  { id: 8, titles: titles('Food'), words: { en: 9, ru: 9, uk: 0 } },
];
const room = {
  code: CODE,
  language: 'en',
  theme: { id: 7, titles: titles('Travel') },
  roundSeconds: 60,
  targetScore: 30,
  status: 'lobby',
  hostId: 'u1',
  version: 2,
  players: [
    player('u1', 'Marta', 1),
    player('u2', 'Oksana', 2),
    player('u3', 'Vetal', 1),
    player('u4', 'Kit', 2),
  ],
};

let stops: (() => void)[];

beforeEach(() => {
  fakeSocket.reset();
  const me = { id: 'u1', email: 'a@b.cd', nickname: 'Marta', role: 'player', uiLocale: 'en' };
  answer('get', '/me', 200, me);
  answer('get', '/me/room', 200, room);
  answer('get', `/rooms/${CODE}`, 200, room);
  answer('get', '/themes', 200, themes);
  stops = [followRoom(), keepConnected()];
  startSession('token');
  fakeSocket.accept();
  fakeSocket.sent.length = 0;
});

afterEach(() => stops.forEach((stop) => stop()));

const receive = (event: string, payload: object) => act(() => fakeSocket.receive(event, payload));
const startButton = () => screen.getByRole('button', { name: 'Start the game' });
const score = () => screen.getByLabelText('Points to win');
const openLobby = async () => {
  open(`/room/${CODE}`);
  await screen.findByLabelText('Game language');
};
/** The acknowledgement comes when the test says so. */
const holdAnswer = () => {
  let release: (answer: object) => void = () => {};
  const held = new Promise((resolve) => (release = resolve));
  fakeSocket.answer = () => held;
  return (result: object) => act(async () => release(result));
};

describe('the players', () => {
  const choose = async (nickname: string, action: string) => {
    await userEvent.click(screen.getByRole('button', { name: `Actions: ${nickname}` }));
    await userEvent.click(await screen.findByRole('menuitem', { name: action }));
  };

  it.each([
    ['Remove from the room', 'room:kick'],
    ['Make the host', 'room:host'],
  ])('%s: sends %s', async (action, event) => {
    await openLobby();
    await choose('Oksana', action);
    expect(fakeSocket.sent).toEqual([{ event, payload: { code: CODE, userId: 'u2' } }]);
  });

  it('offers nothing to do with the host', async () => {
    await openLobby();
    expect(screen.getAllByRole('button', { name: /^Actions/ })).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Actions: Marta' })).toBeNull();
  });

  it('says why a player could not be removed', async () => {
    await openLobby();
    fakeSocket.answer = () => ({ ok: false, code: 'PLAYER_NOT_FOUND' });
    await choose('Kit', 'Remove from the room');
    expect(await screen.findByText('This player is not in the room any more')).toBeVisible();
  });

  it('passes the rights with the room', async () => {
    await openLobby();
    receive('room:state', { ...room, version: 3, hostId: 'u2' });
    expect(await screen.findByText(/The host changes the settings/)).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Actions/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Start the game' })).toBeNull();
  });
});

describe('a removed player', () => {
  const removed = 'The host removed you from the room. You can join again.';
  const beRemoved = () => {
    const rest = { ...room, version: 3, hostId: 'u2', players: room.players.slice(1) };
    answer('get', `/rooms/${CODE}`, 200, rest);
    receive('room:kicked', { code: CODE });
  };

  it('is told so until they come back', async () => {
    await openLobby();
    beRemoved();
    expect(await screen.findByText(removed)).toBeVisible();

    const joined = { ...room, version: 4, hostId: 'u2' };
    answer('post', `/rooms/${CODE}/join`, 200, joined);
    await userEvent.click(screen.getByRole('button', { name: 'Join the room' }));
    await screen.findByRole('button', { name: 'Leave' });
    expect(useRemoved.getState().from).toBeNull();
  });

  it('leaves no trace for the next one on this page', async () => {
    await openLobby();
    beRemoved();
    act(() => endSession());
    expect(useRemoved.getState().from).toBeNull();
  });
});

describe('the settings', () => {
  it('are sent at once and stay on the screen until the room comes', async () => {
    await openLobby();
    const release = holdAnswer();
    await userEvent.click(screen.getByRole('radio', { name: '90 s' }));
    expect(fakeSocket.sent).toEqual([
      { event: 'room:settings', payload: { code: CODE, roundSeconds: 90 } },
    ]);
    expect(screen.getByRole('radio', { name: '90 s' })).toBeChecked();
    await release({ ok: true });
    expect(screen.getByRole('radio', { name: '90 s' })).toBeChecked();

    receive('room:state', { ...room, version: 3, roundSeconds: 90 });
    receive('room:state', { ...room, version: 4, roundSeconds: 30 });
    await waitFor(() => expect(screen.getByRole('radio', { name: '30 s' })).toBeChecked());
  });

  it('do not flash back to the old value', async () => {
    await openLobby();
    fireEvent.click(screen.getByRole('radio', { name: '90 s' }));
    // Right after the click, before anything asynchronous.
    expect(screen.getByRole('radio', { name: '90 s' })).toBeChecked();
    await act(async () => {});
  });

  it('go one after another, the later with the earlier', async () => {
    await openLobby();
    const release = holdAnswer();
    await userEvent.click(screen.getByRole('radio', { name: '90 s' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Food' }));
    expect(fakeSocket.sent).toHaveLength(1);
    expect(screen.getByRole('radio', { name: '90 s' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Food' })).toBeChecked();
    await release({ ok: true });
    await waitFor(() => expect(fakeSocket.sent).toHaveLength(2));
    expect(fakeSocket.sent[1]?.payload).toEqual({ code: CODE, roundSeconds: 90, themeId: 8 });
  });

  it('are those of the server again after a refusal', async () => {
    await openLobby();
    fakeSocket.answer = () => ({
      ok: false,
      code: 'VALIDATION_FAILED',
      details: [{ field: 'themeId', code: 'THEME_NOT_PLAYABLE' }],
    });
    await userEvent.click(screen.getByRole('radio', { name: 'Food' }));
    expect(await screen.findByText(/This theme has no words/)).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Travel' })).toBeChecked();
  });

  it('take a theme that has words in the new language', async () => {
    await openLobby();
    const language = screen.getByLabelText('Game language');
    // Ukrainian has no themes.
    expect(within(language).getAllByRole('option')).toHaveLength(2);
    await userEvent.selectOptions(language, 'ru');
    expect(fakeSocket.sent[0]?.payload).toEqual({ code: CODE, language: 'ru', themeId: 8 });
  });

  it('take the score when the field is left or Enter is pressed', async () => {
    await openLobby();
    await userEvent.clear(score());
    await userEvent.type(score(), '50{Enter}');
    await userEvent.tab();
    expect(fakeSocket.sent.map(({ payload }) => payload)).toEqual([
      { code: CODE, targetScore: 50 },
    ]);
  });

  it('do not take a wrong score', async () => {
    await openLobby();
    await userEvent.clear(score());
    await userEvent.type(score(), '5');
    await userEvent.tab();
    expect(await screen.findByText('A whole number from 10 to 100')).toBeVisible();
    await userEvent.click(startButton());
    expect(score()).toHaveFocus();
    expect(fakeSocket.sent).toEqual([]);
  });
});

describe('the start of the game', () => {
  it('waits for the last setting', async () => {
    await openLobby();
    const release = holdAnswer();
    await userEvent.clear(score());
    await userEvent.type(score(), '50');
    await userEvent.click(startButton());
    expect(fakeSocket.sent.map(({ event }) => event)).toEqual(['room:settings']);
    await release({ ok: true });
    await waitFor(() =>
      expect(fakeSocket.sent.map(({ event }) => event)).toEqual(['room:settings', 'game:start']),
    );
  });

  it('does not happen when the last setting is refused, but can be tried again', async () => {
    await openLobby();
    const release = holdAnswer();
    await userEvent.click(screen.getByRole('radio', { name: '90 s' }));
    await userEvent.click(startButton());
    await release({ ok: false, code: 'INTERNAL_ERROR' });
    expect(await screen.findByText(/The server did not manage/)).toBeVisible();
    expect(fakeSocket.sent).toHaveLength(1);

    fakeSocket.answer = () => ({ ok: true });
    await userEvent.click(startButton());
    await waitFor(() => expect(fakeSocket.sent.at(-1)?.event).toBe('game:start'));
  });

  it.each([
    ['someone has no team', [...room.players, player('u5', 'Lyonya', null)]],
    ['a team has one player', room.players.slice(0, 3)],
  ])('is off while %s', async (_, players) => {
    await openLobby();
    receive('room:state', { ...room, version: 3, players });
    await waitFor(() => expect(startButton()).toHaveAttribute('aria-disabled', 'true'));
    await userEvent.click(startButton());
    expect(fakeSocket.sent).toEqual([]);
  });

  it('is off during the maintenance', async () => {
    await openLobby();
    receive('server:maintenance', { enabled: true });
    expect(await screen.findByText('The game can start after the maintenance.')).toBeVisible();
    expect(startButton()).toHaveAttribute('aria-disabled', 'true');
  });

  it('explains a refusal of the server', async () => {
    await openLobby();
    fakeSocket.answer = () => ({ ok: false, code: 'NO_WORDS' });
    await userEvent.click(startButton());
    expect(await screen.findByText(/has no words for this theme/)).toBeVisible();
  });

  it('fixes the teams and the settings', async () => {
    await openLobby();
    receive('room:state', { ...room, version: 3, status: 'playing' });
    expect(await screen.findByText(/The game is on/)).toBeVisible();
    expect(screen.queryByLabelText('Game language')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Actions|^Join team/ })).toBeNull();
  });
});
