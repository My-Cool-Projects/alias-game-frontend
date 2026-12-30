import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { startSession, useSession } from '../../shared/session/session.ts';
import { open } from '../../test/open.tsx';
import { answer, refuse } from '../../test/server.ts';

const profile = {
  id: 'u1',
  email: 'marta@example.com',
  nickname: 'Marta',
  role: 'player',
  uiLocale: 'en',
};
const OLD = 'old password';
const NEW = 'correct horse';

beforeEach(() => {
  answer('get', '/me', 200, profile);
});

/** One of the two cards of the page, which have a field with the same name. */
const openCard = async (title: string) => {
  startSession('token');
  open('/profile/security');
  const heading = await screen.findByRole('heading', { level: 2, name: title });
  const card = within(heading.closest('section')!);
  return {
    ...card,
    type: async (label: string, text: string) => {
      await userEvent.clear(card.getByLabelText(label));
      await userEvent.type(card.getByLabelText(label), text);
    },
    submit: () => userEvent.click(card.getByRole('button')),
  };
};

describe('security page', () => {
  it('is for players only', async () => {
    const router = open('/profile/security');
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('is a part of the profile', async () => {
    answer('get', '/me/stats', 200, {});
    startSession('token');
    open('/profile');
    await userEvent.click(await screen.findByRole('link', { name: 'Email and password' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Lock and key' })).toBeVisible();
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Profile');
    expect(await screen.findByText('Now: marta@example.com')).toBeVisible();
  });
});

describe('changing the password', () => {
  it('sends it, forgets what was typed and stays signed in', async () => {
    const received = answer('post', '/me/password', 204);
    const card = await openCard('Change the password');
    await card.type('Current password', OLD);
    await card.type('New password', NEW);
    await card.type('New password again', NEW);
    await card.submit();
    expect(await card.findByText('The password is changed')).toBeVisible();
    expect(received).toEqual([{ currentPassword: OLD, password: NEW, passwordConfirmation: NEW }]);
    expect(card.getByLabelText('Current password')).toHaveValue('');
    expect(card.getByLabelText('New password')).toHaveValue('');
    expect(useSession.getState().status).toBe('player');
  });

  it('checks the form, and tells when the current password is wrong', async () => {
    refuse('post', '/me/password', 400, 'INVALID_CURRENT_PASSWORD');
    const card = await openCard('Change the password');
    await card.type('Current password', OLD);
    await card.type('New password', NEW);
    await card.type('New password again', 'another one');
    await card.submit();
    expect(await card.findByText('The passwords do not match')).toBeVisible();

    await card.type('New password again', NEW);
    await card.submit();
    const current = card.getByLabelText('Current password');
    await waitFor(() => expect(current).toHaveAccessibleDescription('Wrong password'));
    expect(current).toHaveFocus();
  });
});

describe('changing the email', () => {
  it('sends a link to the new address', async () => {
    const received = answer('post', '/me/email', 202);
    const card = await openCard('Change the email');
    await card.type('New email', 'new@example.com');
    await card.type('Current password', OLD);
    await card.submit();
    expect(await card.findByText('new@example.com')).toBeVisible();
    expect(received).toEqual([{ email: 'new@example.com', currentPassword: OLD }]);
    expect(card.getByLabelText('Current password')).toHaveValue('');
    expect(card.getByText('Now: marta@example.com')).toBeVisible();
  });

  it('shows the refusals under their fields', async () => {
    const card = await openCard('Change the email');
    await card.type('New email', profile.email);
    await card.type('Current password', OLD);
    const email = card.getByLabelText('New email');

    refuse('post', '/me/email', 400, 'VALIDATION_FAILED', [{ field: 'email', code: 'SAME_EMAIL' }]);
    await card.submit();
    await waitFor(() => expect(email).toHaveAccessibleDescription('This is your email already'));

    refuse('post', '/me/email', 409, 'EMAIL_TAKEN');
    await card.type('New email', 'kit@example.com');
    await card.submit();
    await waitFor(() =>
      expect(email).toHaveAccessibleDescription('There is already an account with this email'),
    );
  });

  it('shows the new address after the link is opened here', async () => {
    answer('post', '/auth/email/confirm', 204);
    startSession('token');
    const router = open('/profile/security');
    expect(await screen.findByText('Now: marta@example.com')).toBeVisible();
    answer('get', '/me', 200, { ...profile, email: 'new@example.com' });
    await router.navigate('/confirm-email?token=t');
    await userEvent.click(await screen.findByRole('link', { name: 'Continue' }));
    await router.navigate('/profile/security');
    expect(await screen.findByText('Now: new@example.com')).toBeVisible();
  });
});
