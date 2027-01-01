import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { open } from '../../test/open.tsx';
import { operator } from './operator.ts';

describe('the privacy policy', () => {
  const unset = { ...operator };
  afterEach(() => Object.assign(operator, unset));

  it('names who answers for the data', async () => {
    Object.assign(operator, { name: 'Marta Example', email: 'privacy@example.com' });
    open('/privacy');
    expect(await screen.findByText(/Marta Example is responsible/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'privacy@example.com' })).toHaveAttribute(
      'href',
      'mailto:privacy@example.com',
    );
    expect(screen.queryByText(/This is a draft/)).toBeNull();
  });

  it('says that it is a draft while nobody is named', async () => {
    Object.assign(operator, { name: 'Marta Example', email: undefined });
    open('/privacy');
    expect(await screen.findByText(/This is a draft/)).toBeVisible();
    expect(screen.queryByText(/Marta Example/)).toBeNull();
  });

  it('opens beside the registration form, which keeps what is filled in', async () => {
    open('/register');
    const link = await screen.findByRole('link', { name: 'Privacy policy (opens in a new tab)' });
    expect(link).toHaveAttribute('href', '/privacy');
    expect(link).toHaveAttribute('target', '_blank');
  });
});
