import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest';

import { i18n } from '../../i18n/index.ts';
import { startSession } from '../../shared/session/session.ts';
import { followProfileLanguage } from '../../shared/session/use-profile.ts';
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
  onTestFinished(followProfileLanguage());
});

const openProfile = async () => {
  startSession('token');
  open('/profile');
  return await screen.findByLabelText('Nickname');
};

describe('profile page', () => {
  it('is for players only', async () => {
    const router = open('/profile');
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('shows the statistics and the account', async () => {
    expect(await openProfile()).toHaveValue('Marta');
    expect(screen.getByRole('heading', { level: 1, name: 'Marta' })).toBeVisible();
    expect(screen.getByText('marta@example.com')).toBeVisible();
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

  it('marks its place in the menu, which players have instead of the languages', async () => {
    await openProfile();
    const menu = within(screen.getByRole('navigation'));
    expect(menu.getByRole('link', { current: 'page' })).toHaveTextContent('Profile');
    expect(menu.getAllByRole('link')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /Interface language/ })).not.toBeInTheDocument();
  });
});

describe('profile form', () => {
  it('sends the new nickname only and shows it', async () => {
    const received = answer('patch', '/me', 200, { ...profile, nickname: 'Marta_2' });
    await userEvent.type(await openProfile(), '_2');
    await press('Save');
    expect(await screen.findByText('Saved')).toBeVisible();
    expect(received).toEqual([{ nickname: 'Marta_2' }]);
    expect(screen.getByRole('heading', { level: 1, name: 'Marta_2' })).toBeVisible();

    await userEvent.type(screen.getByLabelText('Nickname'), '3');
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });

  it('changes the language of the app when it is saved', async () => {
    const received = answer('patch', '/me', 200, { ...profile, uiLocale: 'uk' });
    await openProfile();
    await userEvent.selectOptions(screen.getByLabelText('Interface language'), 'uk');
    expect(i18n.language).toBe('en');
    await press('Save');
    expect(await screen.findByText('Збережено')).toBeVisible();
    expect(received).toEqual([{ uiLocale: 'uk' }]);
    expect(localStorage.getItem('alias.language')).toBe('uk');
  });

  it('sends nothing when nothing has changed', async () => {
    const received = answer('patch', '/me', 200, profile);
    await openProfile();
    await press('Save');
    expect(await screen.findByText('Saved')).toBeVisible();
    expect(received).toEqual([]);
  });

  it('checks the nickname and tells when it is taken', async () => {
    refuse('patch', '/me', 409, 'NICKNAME_TAKEN');
    const nickname = await openProfile();
    await userEvent.clear(nickname);
    await userEvent.type(nickname, 'Марта');
    await press('Save');
    await waitFor(() =>
      expect(nickname).toHaveAccessibleDescription('Only English letters, digits, _ and -'),
    );
    await userEvent.clear(nickname);
    await userEvent.type(nickname, 'Oksana');
    await press('Save');
    await waitFor(() => expect(nickname).toHaveAccessibleDescription('This nickname is taken'));
    expect(screen.getByRole('heading', { level: 1, name: 'Marta' })).toBeVisible();
  });
});

describe('the language of the account', () => {
  it('replaces the one of the browser after signing in', async () => {
    answer('get', '/me', 200, { ...profile, uiLocale: 'ru' });
    open('/rules');
    expect(screen.getByRole('heading', { level: 1, name: 'Rules' })).toBeVisible();
    startSession('token');
    expect(await screen.findByRole('heading', { level: 1, name: 'Правила' })).toBeVisible();
  });
});
