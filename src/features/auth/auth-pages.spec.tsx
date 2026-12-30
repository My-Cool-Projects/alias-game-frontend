import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { i18n } from '../../i18n/index.ts';
import { startSession, useSession } from '../../shared/session/session.ts';
import { open } from '../../test/open.tsx';
import { answer, refuse, server } from '../../test/server.ts';

const EMAIL = 'marta@example.com';
const PASSWORD = 'correct horse';
const profile = { id: '1', email: EMAIL, nickname: 'Marta', role: 'player', uiLocale: 'en' };

const type = async (label: string, text: string) =>
  userEvent.type(await screen.findByLabelText(label), text);
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

describe('registration', () => {
  const fill = async () => {
    await type('Email', EMAIL);
    await type('Nickname', 'Marta');
    await userEvent.click(screen.getByRole('checkbox'));
  };

  it('sends the account with the language of the interface and shows where the link went', async () => {
    const received = answer('post', '/auth/register', 202);
    open('/register');
    await screen.findByLabelText('Email');
    await i18n.changeLanguage('uk');
    await type('Email', EMAIL);
    await type('Нік', 'Marta');
    await userEvent.click(screen.getByRole('checkbox'));
    await press('Зареєструватися');

    expect(await screen.findByText(EMAIL)).toBeVisible();
    expect(received).toEqual([
      { email: EMAIL, nickname: 'Marta', dataConsent: true, uiLocale: 'uk' },
    ]);
  });

  it('checks the form before sending it', async () => {
    const received = answer('post', '/auth/register', 202);
    open('/register');
    await type('Email', 'marta');
    await type('Nickname', 'Марта');
    await press('Sign up');

    expect(await screen.findByText('This does not look like an email')).toBeVisible();
    expect(screen.getByText('Only English letters, digits, _ and -')).toBeVisible();
    expect(screen.getByText('We cannot create an account without your consent')).toBeVisible();
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(received).toEqual([]);
  });

  it('shows a taken nickname under its field', async () => {
    refuse('post', '/auth/register', 409, 'NICKNAME_TAKEN');
    open('/register');
    await fill();
    await press('Sign up');

    await waitFor(() =>
      expect(screen.getByLabelText('Nickname')).toHaveAccessibleDescription(
        'This nickname is taken',
      ),
    );
    expect(screen.getByLabelText('Nickname')).toBeInvalid();
    expect(screen.getByLabelText('Nickname')).toHaveFocus();
  });

  it('shows the rules only the server checked', async () => {
    refuse('post', '/auth/register', 400, 'VALIDATION_FAILED', [
      { field: 'email', code: 'INVALID_EMAIL' },
    ]);
    open('/register');
    await fill();
    await press('Sign up');
    expect(await screen.findByText('This does not look like an email')).toBeVisible();
  });

  it('sends the link again', async () => {
    answer('post', '/auth/register', 202);
    const received = answer('post', '/auth/activation/resend', 202);
    open('/register');
    await fill();
    await press('Sign up');
    await screen.findByText(EMAIL);
    await press('Send again');
    expect(await screen.findByText(/^Sent\./)).toBeVisible();
    expect(received).toEqual([{ email: EMAIL }]);
  });
});

describe('login', () => {
  const logIn = async () => {
    await type('Email', EMAIL);
    await type('Password', PASSWORD);
    await press('Log in');
  };

  it('opens the home page, and logging out brings the landing page back', async () => {
    answer('post', '/auth/login', 200, { accessToken: 'token', expiresIn: 900 });
    answer('get', '/me', 200, profile);
    answer('post', '/auth/logout', 204);
    open('/login');
    await logIn();

    await userEvent.click(await screen.findByRole('link', { name: 'Profile' }));
    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Marta' })).toBeVisible();

    await press('Log out');
    expect(await screen.findByRole('heading', { name: 'Don’t say it' })).toBeVisible();
    expect(useSession.getState().status).toBe('guest');
  });

  it('tells when the email or the password is wrong', async () => {
    refuse('post', '/auth/login', 401, 'INVALID_CREDENTIALS');
    open('/login');
    await logIn();
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password');
  });

  it('tells how long to wait after too many attempts', async () => {
    answer(
      'post',
      '/auth/login',
      429,
      { statusCode: 429, code: 'TOO_MANY_REQUESTS', message: '' },
      { 'Retry-After': '601' },
    );
    open('/login');
    await logIn();
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again in 11 min.');
  });

  it('tells when there is no connection', async () => {
    server.use(http.post('*/api/v1/auth/login', () => HttpResponse.error()));
    open('/login');
    await logIn();
    expect(await screen.findByRole('alert')).toHaveTextContent('No connection to the server');
  });

  it('offers a new link when the account is not activated', async () => {
    refuse('post', '/auth/login', 403, 'ACCOUNT_NOT_ACTIVATED');
    const received = answer('post', '/auth/activation/resend', 202);
    open('/login');
    await logIn();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Send the activation link again' }),
    );
    expect(await screen.findByText(EMAIL)).toBeVisible();
    expect(received).toEqual([{ email: EMAIL }]);
  });

  it('does not show a text it does not know', async () => {
    open('/login?notice=<b>hi</b>');
    await screen.findByLabelText('Email');
    expect(screen.queryByText(/hi/)).not.toBeInTheDocument();
  });

  it('sends a signed-in player to the home page', async () => {
    startSession('token');
    answer('get', '/me', 200, profile);
    const router = open('/login');
    expect(await screen.findByRole('heading', { name: 'Shall we play?' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/');
  });
});

describe('the end of a session', () => {
  it('explains that another device took it', async () => {
    startSession('token');
    refuse('get', '/me/room', 401, 'SESSION_REPLACED');
    const router = open('/');
    expect(await screen.findByText(/logged in on another device/)).toBeVisible();
    expect(router.state.location.pathname).toBe('/login');
  });

  it.each(['/', '/login'])('explains it after a reload of %s too', async (path) => {
    useSession.setState({ status: 'unknown' });
    refuse('post', '/auth/refresh', 401, 'REFRESH_TOKEN_INVALID');
    open(path);
    expect(await screen.findByText(/session has ended/)).toBeVisible();
  });
});

describe('links from emails', () => {
  const setPassword = async (submit: string, again = PASSWORD) => {
    await type('New password', PASSWORD);
    await type('New password again', again);
    await press(submit);
  };

  it.each([
    ['/activate', '/auth/activate', 'Activate the account', /account is activated/],
    ['/reset', '/auth/password/reset', 'Save the password', /password is changed/],
  ])('%s sets the password and leads to the login', async (page, path, submit, notice) => {
    const received = answer('post', path, 204);
    open(`${page}?token=abc`);
    await setPassword(submit);

    expect(await screen.findByText(notice)).toBeVisible();
    expect(received).toEqual([
      { token: 'abc', password: PASSWORD, passwordConfirmation: PASSWORD },
    ]);
  });

  it('compares the two passwords', async () => {
    open('/activate?token=abc');
    await setPassword('Activate the account', 'another');
    expect(await screen.findByText('The passwords do not match')).toBeVisible();
  });

  it('offers a new link when this one is used up', async () => {
    refuse('post', '/auth/password/reset', 400, 'TOKEN_INVALID');
    const received = answer('post', '/auth/password/forgot', 202);
    open('/reset?token=abc');
    await setPassword('Save the password');

    await screen.findByRole('heading', { name: 'The link does not work' });
    await type('Email', EMAIL);
    await press('Send a new link');
    expect(await screen.findByText(EMAIL)).toBeVisible();
    expect(received).toEqual([{ email: EMAIL }]);
  });

  it('treats an address without a token as a dead link', async () => {
    open('/activate');
    expect(await screen.findByRole('heading', { name: 'The link does not work' })).toBeVisible();
  });

  it('confirms the new email exactly once', async () => {
    const received = answer('post', '/auth/email/confirm', 204);
    open('/confirm-email?token=abc');
    expect(await screen.findByRole('heading', { name: 'The email is changed' })).toBeVisible();
    expect(received).toEqual([{ token: 'abc' }]);
  });
});

describe('forgotten password', () => {
  it('tells when there is no such account', async () => {
    refuse('post', '/auth/password/forgot', 404, 'ACCOUNT_NOT_FOUND');
    open('/forgot');
    await type('Email', EMAIL);
    await press('Send the link');
    expect(await screen.findByText('There is no account with this email')).toBeVisible();
  });
});
