import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { endSession, startSession } from '../../shared/session/session.ts';
import { keepConnected } from '../../shared/socket/game-socket.ts';
import { fakeSocket } from '../../test/fake-socket.ts';
import { open } from '../../test/open.tsx';
import { answer } from '../../test/server.ts';
import { clearChat, useChat } from '../chat/chat-store.ts';
import { followRoom } from './live-room.ts';

vi.mock('socket.io-client', async () => {
  const { fakeSocket: socket } = await import('../../test/fake-socket.ts');
  return { io: (_: string, options: Parameters<typeof socket.init>[0]) => socket.init(options) };
});

const CODE = 'K7P2QX9M';
const player = (userId: string, nickname: string, teamNo: 1 | 2 | null, online?: boolean) => ({
  userId,
  nickname,
  teamNo,
  online,
});
const room = {
  code: CODE,
  language: 'en',
  theme: { id: 7, titles: { en: 'Travel', ru: 'Путешествия', uk: 'Подорожі' } },
  roundSeconds: 60,
  targetScore: 30,
  status: 'lobby',
  hostId: 'u1',
  rules: { guessPoints: 1, skipLimit: 3, skipPenalty: 1, streakLength: 5, streakBonus: 1 },
  version: 2,
  players: [
    player('u1', 'Marta', 1, true),
    player('u2', 'Oksana', 2, false),
    player('u3', 'Vetal', null, true),
  ],
};
/** As REST answers: without who is online. */
const restRoom = {
  ...room,
  players: room.players.map((one) => ({ ...one, online: undefined })),
};

let stops: (() => void)[];

beforeEach(async () => {
  fakeSocket.reset();
  answer('get', '/me', 200, {
    id: 'u1',
    email: 'a@b.cd',
    nickname: 'Marta',
    role: 'player',
    uiLocale: 'en',
  });
  answer('get', '/me/room', 200, restRoom);
  answer('get', `/rooms/${CODE}`, 200, restRoom);
  stops = [followRoom(), keepConnected()];
  startSession('token');
  fakeSocket.accept();
});

afterEach(() => {
  stops.forEach((stop) => stop());
  clearChat();
});

const receive = (event: string, payload: object) => act(() => fakeSocket.receive(event, payload));
const group = (name: string) => within(screen.getByRole('region', { name }));
const names = (name: string) =>
  group(name)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);

const openLobby = async () => {
  open(`/room/${CODE}`);
  await screen.findByRole('region', { name: 'Team 1' });
  receive('room:state', room);
};

describe('the teams', () => {
  it('shows who is where, the host, the player and who is offline', async () => {
    await openLobby();
    expect(names('Team 1')).toEqual(['Marta, host, you']);
    await waitFor(() => expect(names('Team 2')).toEqual(['Oksana, offline']));
    expect(names('No team yet')).toEqual(['Vetal, choosing a team']);
    expect(group('Team 1').getByText('1 of 6')).toBeVisible();
    expect(group('Team 1').getByText('You are in this team')).toBeVisible();
  });

  it('follows players going offline and coming back', async () => {
    await openLobby();
    receive('room:presence', { userId: 'u2', online: true });
    await waitFor(() => expect(names('Team 2')).toEqual(['Oksana']));
    receive('room:presence', { userId: 'u3', online: false });
    await waitFor(() => expect(names('No team yet')).toEqual(['Vetal, offline, choosing a team']));
  });

  it('keeps who is offline when REST answers without it', async () => {
    receive('room:state', room);
    const received = answer('get', `/rooms/${CODE}`, 200, restRoom);
    open(`/room/${CODE}`);
    await screen.findByRole('region', { name: 'Team 1' });
    await waitFor(() => expect(received).not.toHaveLength(0));
    await act(async () => {});
    expect(names('Team 2')).toEqual(['Oksana, offline']);
  });

  it('moves the player when the server says so', async () => {
    await openLobby();
    await userEvent.click(screen.getByRole('button', { name: 'Join this team Team 2' }));
    expect(fakeSocket.sent.at(-1)).toEqual({
      event: 'team:join',
      payload: { code: CODE, teamNo: 2 },
    });
    expect(names('Team 1')).toEqual(['Marta, host, you']);

    const players = [player('u1', 'Marta', 2, true), ...room.players.slice(1)];
    receive('room:state', { ...room, version: 3, players });
    await waitFor(() => expect(names('Team 2')).toEqual(['Marta, host, you', 'Oksana, offline']));
  });

  it('explains a refusal', async () => {
    await openLobby();
    fakeSocket.answer = () => ({ ok: false, code: 'TEAM_FULL' });
    await userEvent.click(screen.getByRole('button', { name: 'Join this team Team 2' }));
    expect(await screen.findByText(/The team is full/)).toBeVisible();
  });

  it('does not offer a full team', async () => {
    await openLobby();
    const six = Array.from({ length: 6 }, (_, index) => player(`x${index}`, `P_${index}`, 2));
    receive('room:state', { ...room, version: 3, players: [room.players[0], ...six] });
    await waitFor(() => expect(group('Team 2').getByText('6 of 6')).toBeVisible());
    expect(screen.queryByRole('button', { name: 'Join this team Team 2' })).not.toBeInTheDocument();
  });
});

describe('the link of the room', () => {
  it('is copied', async () => {
    const user = userEvent.setup();
    await openLobby();
    await user.click(screen.getByRole('button', { name: 'Copy the link' }));
    expect(await screen.findByText('Copied')).toBeVisible();
    expect(await navigator.clipboard.readText()).toBe(`${location.origin}/room/${CODE}`);
  });

  it('is shown when the browser does not let copy', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await openLobby();
    await user.click(screen.getByRole('button', { name: 'Copy the link' }));
    expect(await screen.findByText(`${location.origin}/room/${CODE}`)).toBeVisible();
  });
});

describe('the chat', () => {
  const message = (id: string, userId: string, text: string) => ({
    code: CODE,
    id,
    clientId: id,
    userId,
    kind: 'lobby',
    text,
    number: null,
    createdAt: '2026-12-30T10:00:00Z',
  });
  const lines = () =>
    within(screen.getByRole('log'))
      .queryAllByRole('listitem')
      .map((item) => item.textContent);
  const field = () => screen.getByRole('textbox', { name: 'Message' });
  const sent = () => fakeSocket.sent.filter(({ event }) => event === 'chat:message');

  it('joins the history with messages that came before it', async () => {
    await openLobby();
    receive('chat:message', message('10', 'u2', 'third'));
    receive('chat:history', {
      code: CODE,
      messages: [message('8', 'u2', 'first'), message('9', 'u1', 'second')],
    });
    receive('chat:message', message('10', 'u2', 'third'));
    await waitFor(() =>
      expect(lines()).toEqual(['Oksana: first', 'Marta: second', 'Oksana: third']),
    );
  });

  it('keeps the names of players who left', async () => {
    await openLobby();
    receive('chat:history', {
      code: CODE,
      messages: [message('1', 'u2', 'bye'), message('2', 'u9', 'hi')],
    });
    receive('room:state', { ...room, version: 3, players: [room.players[0]] });
    await waitFor(() => expect(screen.queryByRole('region', { name: 'No team yet' })).toBeNull());
    expect(lines()).toEqual(['Oksana: bye', 'Former player: hi']);
  });

  it('shows markup as the text it is', async () => {
    await openLobby();
    receive('chat:message', message('1', 'u2', '<img src=x onerror=alert(1)>'));
    await waitFor(() => expect(lines()).toEqual(['Oksana: <img src=x onerror=alert(1)>']));
  });

  it('sends with Enter, breaks the line with Shift+Enter and clears the field', async () => {
    await openLobby();
    await userEvent.type(field(), '  Hello{Shift>}{Enter}{/Shift}all  {Enter}');
    await waitFor(() => expect(field()).toHaveValue(''));
    expect(sent()).toEqual([
      {
        event: 'chat:message',
        payload: { code: CODE, clientId: expect.any(String), text: 'Hello\nall' },
      },
    ]);
  });

  it('does not send an empty message', async () => {
    await openLobby();
    await userEvent.type(field(), '   {Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(sent()).toEqual([]);
  });

  it('sends a message without an answer again as the same one', async () => {
    await openLobby();
    fakeSocket.answer = () => new Error('operation has timed out');
    await userEvent.type(field(), 'Hello{Enter}');
    expect(await screen.findByText(/No connection to the server/)).toBeVisible();
    expect(field()).toHaveValue('Hello');

    fakeSocket.answer = () => ({ ok: true });
    await userEvent.type(field(), '{Enter}');
    await waitFor(() => expect(field()).toHaveValue(''));
    await userEvent.type(field(), 'Hello{Enter}');
    await waitFor(() => expect(sent()).toHaveLength(3));
    const ids = sent().map(({ payload }) => (payload as { clientId: string }).clientId);
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[0]);
  });

  it('says when to write again after too many messages', async () => {
    await openLobby();
    fakeSocket.answer = () => ({
      ok: false,
      code: 'CHAT_RATE_LIMITED',
      details: { retryAfterMs: 2300 },
    });
    await userEvent.type(field(), 'Hello{Enter}');
    expect(await screen.findByText('Too many messages. Try again in 3 s.')).toBeVisible();
  });

  it('is gone after a logout', async () => {
    await openLobby();
    receive('chat:message', message('1', 'u2', 'secret'));
    act(() => endSession());
    expect(useChat.getState().messages).toEqual([]);
  });
});
