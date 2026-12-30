import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { i18n } from '../../i18n/index.ts';
import { keepInvitation, takeInvitation } from '../../shared/session/invitation.ts';
import { endSession, startSession } from '../../shared/session/session.ts';
import { open } from '../../test/open.tsx';
import { answer, refuse } from '../../test/server.ts';

const CODE = 'K7P2QX9M';
const marta = { userId: 'u1', nickname: 'Marta', teamNo: null, joinedAt: '2026-12-30T10:00:00Z' };
const oksana = { userId: 'u2', nickname: 'Oksana', teamNo: 1, joinedAt: '2026-12-30T10:01:00Z' };
const travel = {
  id: 7,
  code: 'travel',
  titles: { en: 'Travel', ru: 'Путешествия', uk: 'Подорожі' },
};
const food = { id: 3, code: 'food', titles: { en: 'Food', ru: 'Еда', uk: 'Їжа' } };
const themes = [
  { ...food, words: { en: 20, ru: 30, uk: 0 } },
  { ...travel, words: { en: 0, ru: 40, uk: 50 } },
];
const room = {
  code: CODE,
  language: 'ru',
  theme: travel,
  roundSeconds: 60,
  targetScore: 30,
  status: 'lobby',
  hostId: 'u1',
  rules: { guessPoints: 1, skipLimit: 3, skipPenalty: 1, streakLength: 5, streakBonus: 1 },
  version: 1,
  players: [marta],
};

const press = async (name: string) => userEvent.click(await screen.findByRole('button', { name }));

beforeEach(() => {
  startSession('token');
  answer('get', '/me', 200, {
    id: 'u1',
    email: 'marta@example.com',
    nickname: 'Marta',
    role: 'player',
    uiLocale: 'en',
  });
  answer('get', '/me/room', 204);
  answer('get', '/themes', 200, themes);
  answer('get', `/rooms/${CODE}`, 200, room);
});

describe('joining by code', () => {
  const enter = async (code: string) => {
    await userEvent.type(await screen.findByLabelText('Room code'), code);
    await press('Join the room');
  };

  it('takes the code in any case and opens the room', async () => {
    const received = answer('post', `/rooms/${CODE}/join`, 200, room);
    const router = open('/');
    await enter(' k7p2qx9m ');
    expect(await screen.findByRole('heading', { level: 1, name: CODE })).toBeVisible();
    expect(received).toHaveLength(1);
    expect(router.state.location.pathname).toBe(`/room/${CODE}`);
  });

  it('does not send a code that cannot exist', async () => {
    const received = answer('post', `/rooms/${CODE}/join`, 200, room);
    open('/');
    await enter('K7P2QX90');
    expect(await screen.findByText(/A code has 8 letters and digits/)).toBeVisible();
    expect(received).toEqual([]);
  });

  it.each([
    [404, 'ROOM_NOT_FOUND', /no room with this code/],
    [409, 'ROOM_FULL', /room is full/],
    [409, 'ROOM_IN_GAME', /already running/],
  ])('shows %s %s under the field', async (status, code, text) => {
    refuse('post', `/rooms/${CODE}/join`, status, code);
    open('/');
    await enter(CODE);
    await waitFor(() =>
      expect(screen.getByLabelText('Room code')).toHaveAccessibleDescription(text),
    );
  });
});

describe('the start page of a player in a room', () => {
  it('leads back to the room', async () => {
    answer('get', '/me/room', 200, room);
    open('/');
    expect(await screen.findByText('Русский, “Travel”, players: 1')).toBeVisible();
    await userEvent.click(screen.getByRole('link', { name: 'Back to the room' }));
    expect(await screen.findByRole('heading', { level: 1, name: CODE })).toBeVisible();
  });
});

describe('creating a room', () => {
  it('offers the themes that have words in the game language', async () => {
    open('/create');
    expect(await screen.findByRole('radio', { name: 'Food' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Travel' })).not.toBeInTheDocument();

    const language = screen.getByLabelText('Game language');
    await userEvent.selectOptions(language, 'ru');
    expect(screen.getByRole('radio', { name: 'Travel' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Food' })).toBeChecked();

    await userEvent.selectOptions(language, 'uk');
    expect(screen.queryByRole('radio', { name: 'Food' })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Travel' })).toBeChecked();
  });

  it('sends the chosen settings and opens the room', async () => {
    const received = answer('post', '/rooms', 201, room);
    const router = open('/create');
    await userEvent.selectOptions(await screen.findByLabelText('Game language'), 'uk');
    await userEvent.click(screen.getByRole('radio', { name: '90 s' }));
    await userEvent.clear(screen.getByLabelText('Points to win'));
    await userEvent.type(screen.getByLabelText('Points to win'), '45');
    await press('Create the room');

    await screen.findByRole('heading', { level: 1, name: CODE });
    expect(received).toEqual([{ language: 'uk', themeId: 7, roundSeconds: 90, targetScore: 45 }]);
    expect(router.state.location.pathname).toBe(`/room/${CODE}`);
  });

  it('starts with the language of the interface', async () => {
    await i18n.changeLanguage('ru');
    open('/create');
    expect(await screen.findByLabelText('Язык игры')).toHaveValue('ru');
  });

  it.each(['', '9', '101', '20.5', 'ten'])('refuses "%s" points', async (points) => {
    const received = answer('post', '/rooms', 201, room);
    open('/create');
    const field = await screen.findByLabelText('Points to win');
    await userEvent.clear(field);
    if (points) await userEvent.type(field, points);
    await press('Create the room');
    expect(await screen.findByText('A whole number from 10 to 100')).toBeVisible();
    expect(received).toEqual([]);
  });

  it('says when a language has no themes', async () => {
    answer('get', '/themes', 200, [themes[1]!]);
    open('/create');
    expect(await screen.findByText(/no themes with words/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Create the room' })).not.toBeInTheDocument();
  });

  it.each([
    [409, 'ALREADY_IN_ROOM', /You are in another room/],
    [503, 'MAINTENANCE_MODE', /under maintenance/],
  ])('explains %s %s', async (status, code, text) => {
    refuse('post', '/rooms', status, code);
    open('/create');
    await press('Create the room');
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });

  it('shows a theme that lost its words under the themes', async () => {
    refuse('post', '/rooms', 400, 'VALIDATION_FAILED', [
      { field: 'themeId', code: 'THEME_NOT_PLAYABLE' },
    ]);
    open('/create');
    await press('Create the room');
    await waitFor(() =>
      expect(screen.getByRole('group', { name: 'Theme' })).toHaveAccessibleDescription(
        /no words in the chosen language/,
      ),
    );
  });

  it('lets the player ask again when the themes did not load', async () => {
    refuse('get', '/themes', 429, 'TOO_MANY_REQUESTS');
    open('/create');
    await screen.findByText(/Too many attempts/);
    answer('get', '/themes', 200, themes);
    await press('Try again');
    expect(await screen.findByRole('radio', { name: 'Food' })).toBeVisible();
  });
});

describe('the page of a room', () => {
  it('shows a guest of the room what is played and with whom', async () => {
    answer('get', `/rooms/${CODE}`, 200, {
      ...room,
      hostId: 'u2',
      players: [oksana, { ...oksana, userId: 'u3', nickname: 'Kit_42' }],
    });
    open(`/room/${CODE.toLowerCase()}`);
    expect(await screen.findByText('Travel')).toBeVisible();
    expect(screen.getByText('Oksana, Kit_42')).toBeVisible();
  });

  it.each([204, 'NOT_IN_ROOM', 'ROOM_NOT_FOUND'])('leaves the room (%s)', async (result) => {
    if (typeof result === 'string') refuse('post', `/rooms/${CODE}/leave`, 409, result);
    else answer('post', `/rooms/${CODE}/leave`, result);
    const router = open(`/room/${CODE}`);
    await press('Leave');
    expect(await screen.findByRole('heading', { name: 'Join by code' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/');
  });

  it('lets someone who is not in the room join it', async () => {
    answer('get', `/rooms/${CODE}`, 200, { ...room, hostId: 'u2', players: [oksana] });
    open(`/room/${CODE}`);
    const joined = { ...room, hostId: 'u2', players: [oksana, marta] };
    answer('post', `/rooms/${CODE}/join`, 200, joined);
    await press('Join the room');
    expect(await screen.findByRole('button', { name: 'Leave' })).toBeVisible();
  });

  it.each([
    [404, 'ROOM_NOT_FOUND'],
    [400, 'VALIDATION_FAILED'],
  ])('is not found on %s %s', async (status, code) => {
    refuse('get', '/rooms/NOPE', status, code);
    open('/room/NOPE');
    expect(await screen.findByRole('heading', { level: 1, name: 'Blank wall' })).toBeVisible();
  });
});

it.each(['/create', `/room/${CODE}`])('sends a guest from %s to the login', async (path) => {
  endSession();
  const router = open(path);
  await screen.findByLabelText('Password');
  expect(router.state.location.pathname).toBe('/login');
});

describe('the invitation of a guest', () => {
  const logIn = async () => {
    await userEvent.type(await screen.findByLabelText('Email'), 'marta@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
    await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Log in' }));
  };

  beforeEach(() => {
    endSession();
    answer('post', '/auth/login', 200, { accessToken: 'token' });
  });

  it('leads to the room after the login, once', async () => {
    open(`/room/${CODE.toLowerCase()}`);
    await screen.findByLabelText('Email');
    cleanup();
    // The player signs up meanwhile, and logs in from another tab.
    const router = open('/login?notice=activated');
    await logIn();
    expect(await screen.findByRole('heading', { level: 1, name: CODE })).toBeVisible();
    expect(router.state.location.pathname).toBe(`/room/${CODE}`);
    expect(takeInvitation()).toBeNull();
  });

  it('is forgotten after a day', async () => {
    keepInvitation(CODE);
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 25 * 60 * 60 * 1000);
    expect(takeInvitation()).toBeNull();
    vi.restoreAllMocks();
  });

  it.each(['{', '{"code":"../rules","until":9e15}'])('ignores a broken one: %s', (stored) => {
    localStorage.setItem('alias.invitation', stored);
    expect(takeInvitation()).toBeNull();
  });
});
