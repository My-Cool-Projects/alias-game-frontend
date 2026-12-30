import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { startSession } from '../../shared/session/session.ts';
import { keepConnected } from '../../shared/socket/game-socket.ts';
import { fakeSocket } from '../../test/fake-socket.ts';
import { open } from '../../test/open.tsx';
import { answer, refuse } from '../../test/server.ts';
import { followRoom } from './live-room.ts';

vi.mock('socket.io-client', async () => {
  const { fakeSocket: socket } = await import('../../test/fake-socket.ts');
  return { io: (_: string, options: Parameters<typeof socket.init>[0]) => socket.init(options) };
});

const CODE = 'K7P2QX9M';
const marta = { userId: 'u1', nickname: 'Marta' };
const oksana = { userId: 'u2', nickname: 'Oksana' };
const room = {
  code: CODE,
  language: 'en',
  theme: { id: 7, titles: { en: 'Travel', ru: 'Путешествия', uk: 'Подорожі' } },
  roundSeconds: 60,
  targetScore: 30,
  hostId: 'u1',
  version: 2,
  players: [marta],
};

let stops: (() => void)[];

beforeEach(() => {
  fakeSocket.reset();
  answer('get', '/me', 200, {
    ...marta,
    id: 'u1',
    email: 'a@b.cd',
    role: 'player',
    uiLocale: 'en',
  });
  answer('get', '/me/room', 200, room);
  answer('get', `/rooms/${CODE}`, 200, room);
  stops = [followRoom(), keepConnected()];
  startSession('token');
});

afterEach(() => stops.forEach((stop) => stop()));

const receive = (event: string, payload: object) => act(() => fakeSocket.receive(event, payload));

it('asks for the room at every connection', () => {
  fakeSocket.accept();
  fakeSocket.break();
  fakeSocket.accept();
  expect(fakeSocket.sent.map(({ event }) => event)).toEqual(['room:sync', 'room:sync']);
});

it('asks for a room it has just created', async () => {
  answer('get', '/me/room', 204);
  answer('get', '/themes', 200, [{ ...room.theme, words: { en: 5, ru: 0, uk: 0 } }]);
  answer('post', '/rooms', 201, room);
  act(() => fakeSocket.accept());
  open('/create');
  await userEvent.click(await screen.findByRole('button', { name: 'Create the room' }));
  await screen.findByRole('heading', { level: 1, name: CODE });
  expect(fakeSocket.sent).toHaveLength(2);
});

it('shows changes of the room as they come, and never an older one', async () => {
  open(`/room/${CODE}`);
  await screen.findByRole('button', { name: 'Leave the room' });

  receive('room:state', { ...room, version: 4, players: [marta, oksana] });
  expect(await screen.findByText('Oksana')).toBeVisible();
  receive('room:state', { ...room, version: 3 });
  await act(async () => {});
  expect(screen.getByText('Oksana')).toBeVisible();
});

it('lets a removed player join again', async () => {
  open(`/room/${CODE}`);
  await screen.findByRole('button', { name: 'Leave the room' });

  answer('get', `/rooms/${CODE}`, 200, { ...room, version: 3, hostId: 'u2', players: [oksana] });
  receive('room:kicked', { code: CODE });
  expect(await screen.findByRole('button', { name: 'Join the room' })).toBeVisible();
});

it('finds out after a break that the room is closed', async () => {
  open(`/room/${CODE}`);
  await screen.findByRole('button', { name: 'Leave the room' });

  refuse('get', `/rooms/${CODE}`, 404, 'ROOM_NOT_FOUND');
  fakeSocket.answer = () => ({ ok: false, code: 'NOT_IN_ROOM' });
  act(() => fakeSocket.accept());
  expect(await screen.findByRole('heading', { name: 'Blank wall' })).toBeVisible();
});

it('closes the way to new rooms during the maintenance', async () => {
  open('/');
  await screen.findByRole('link', { name: 'Create a room' });
  receive('server:maintenance', { enabled: true });
  expect(screen.getByRole('button', { name: 'Create a room' })).toBeDisabled();
  expect(screen.getByText(/^Maintenance:/)).toBeVisible();

  receive('server:maintenance', { enabled: false });
  await waitFor(() => expect(screen.getByRole('link', { name: 'Create a room' })).toBeVisible());
});

it('tells on every page that the session moved to another device', async () => {
  const router = open('/rules');
  receive('session:revoked', { code: 'SESSION_REPLACED' });
  expect(await screen.findByText(/logged in on another device/)).toBeVisible();
  expect(router.state.location.pathname).toBe('/login');
});
