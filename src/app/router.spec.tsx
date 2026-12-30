import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it, vi } from 'vitest';

import { ErrorPage } from './ErrorPage.tsx';
import { routes } from './router.tsx';

function open(path: string, table: RouteObject[] = routes) {
  render(<RouterProvider router={createMemoryRouter(table, { initialEntries: [path] })} />);
}

describe('pages', () => {
  it('shows the landing page and leads to the rules', async () => {
    open('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Don’t say it' })).toBeVisible();
    expect(document.title).toBe('Alias Online: a word game for two teams');

    await userEvent.click(screen.getByRole('link', { name: 'Game rules' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Rules' })).toBeVisible();
    expect(document.title).toBe('Rules: Alias Online');
  });

  it('shows the not found page for an unknown address', () => {
    open('/nowhere');
    expect(screen.getByRole('heading', { level: 1, name: 'Blank wall' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Home page' })).toHaveAttribute('href', '/');
  });

  it('shows the error page when a page throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = () => {
      throw new Error('broken');
    };
    open('/', [{ path: '/', Component: Broken, ErrorBoundary: ErrorPage }]);
    expect(screen.getByRole('button', { name: 'Reload' })).toBeVisible();
    expect(screen.queryByText('broken')).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });
});

describe('language menu', () => {
  it('changes the language of the page and remembers it', async () => {
    open('/');
    await userEvent.click(screen.getByRole('button', { name: 'Interface language: English' }));
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toBeChecked();
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Українська' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Скажи інакше' })).toBeVisible();
    expect(document.documentElement.lang).toBe('uk');
    expect(localStorage.getItem('alias.language')).toBe('uk');
  });

  it('works with the keyboard and gives the focus back', async () => {
    open('/');
    const trigger = screen.getByRole('button', { name: /Interface language/ });
    trigger.focus();
    await userEvent.keyboard('{Enter}{ArrowDown}{Enter}');
    expect(document.documentElement.lang).toBe('ru');

    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('menu')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
