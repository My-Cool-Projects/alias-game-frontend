import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { startSession } from '../../shared/session/session.ts';
import { open } from '../../test/open.tsx';
import { answer, refuse } from '../../test/server.ts';

const profile = {
  id: 'u1',
  email: 'marta@example.com',
  nickname: 'Marta',
  role: 'player',
  uiLocale: 'en',
};
const stats = {
  games: 24,
  wins: 13,
  draws: 1,
  losses: 10,
  wordsGuessed: 86,
  wordsExplained: 112,
  wordsSkipped: 19,
};

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

/** The figures of the statistics as "13 wins". */
const figures = () =>
  screen
    .getAllByRole('term')
    .map((term) => `${term.nextElementSibling?.textContent} ${term.textContent}`);

beforeEach(() => {
  answer('get', '/me', 200, profile);
  answer('get', '/me/stats', 200, stats);
});

const openProfile = async () => {
  startSession('token');
  open('/profile');
  expect(await screen.findByText('marta@example.com')).toBeVisible();
};

describe('profile page', () => {
  it('is for players only', async () => {
    const router = open('/profile');
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('shows the statistics and the account', async () => {
    await openProfile();
    expect(screen.getByRole('heading', { level: 1, name: 'Marta' })).toBeVisible();
    expect(await screen.findByRole('heading', { name: '24 games' })).toBeVisible();
    expect(figures()).toEqual([
      '13 wins',
      '1 draw',
      '10 losses',
      '86 guessed',
      '112 explained',
      '19 skipped',
    ]);
  });

  it('says so when there are no games yet', async () => {
    const zeros = Object.fromEntries(Object.keys(stats).map((key) => [key, 0]));
    answer('get', '/me/stats', 200, zeros);
    await openProfile();
    expect(await screen.findByRole('heading', { name: 'No games yet' })).toBeVisible();
    expect(screen.queryAllByRole('term')).toEqual([]);
  });

  it('keeps the account usable when the statistics fail, and asks again', async () => {
    refuse('get', '/me/stats', 429, 'TOO_MANY_REQUESTS');
    await openProfile();
    expect(await screen.findByText(/Too many attempts/)).toBeVisible();
    answer('get', '/me/stats', 200, stats);
    await press('Try again');
    expect(await screen.findByRole('heading', { name: '24 games' })).toBeVisible();
  });

  it('marks its place in the menu', async () => {
    await openProfile();
    const menu = within(screen.getByRole('navigation'));
    expect(menu.getByRole('link', { current: 'page' })).toHaveTextContent('Profile');
    expect(menu.getAllByRole('link')).toHaveLength(3);
  });
});
