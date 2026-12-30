import { act, screen, waitFor } from '@testing-library/react';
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
  stops = [followRoom(), keepConnected()];
  startSession('token');
  fakeSocket.accept();
  fakeSocket.sent.length = 0;
});

afterEach(() => stops.forEach((stop) => stop()));

const receive = (event: string, payload: object) => act(() => fakeSocket.receive(event, payload));
const openLobby = async () => {
  open(`/room/${CODE}`);
  await screen.findByRole('button', { name: 'Actions: Oksana' });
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
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Actions/ })).toBeNull());
  });

  it('ends the rights with the start of the game', async () => {
    await openLobby();
    receive('room:state', { ...room, version: 3, status: 'playing' });
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Actions|^Join team/ })).toBeNull(),
    );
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
