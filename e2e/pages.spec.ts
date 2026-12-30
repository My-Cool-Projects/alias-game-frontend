import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';

const SCREENS = [
  { name: 'small phone', width: 360, height: 640 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'laptop', width: 1440, height: 900 },
  { name: '2K', width: 2560, height: 1440 },
  { name: '4K', width: 3840, height: 2160 },
  { name: '8K', width: 7680, height: 4320 },
];

const PATHS = ['/', '/rules', '/nowhere', '/login', '/register', '/forgot', '/reset?token=x'];

const CODE = 'K7P2QX9M';
/** The player explains here. */
const GAME_CODE = 'GAME2345';
const PLAYER_PATHS = ['/', '/create', `/room/${CODE}`, '/room/ABCDEFGH', `/room/${GAME_CODE}`];

const LONG_TITLE = 'Путешествия и приключения';
const TITLES = { en: 'Travel and adventures', ru: LONG_TITLE, uk: 'Подорожі та пригоди' };
const ROOM = {
  code: CODE,
  language: 'uk',
  theme: { id: 1, titles: TITLES },
  roundSeconds: 60,
  targetScore: 30,
  status: 'lobby',
  hostId: 'u1',
  rules: { skipLimit: 3, skipPenalty: 1 },
  version: 1,
  players: Array.from({ length: 12 }, (_, index) => ({
    userId: `u${index + 1}`,
    nickname: `Player_with_name_${10 + index}`,
    teamNo: [1, 2, null][index % 3],
  })),
};
const ANSWERS: Record<string, unknown> = {
  'auth/refresh': { accessToken: 'token' },
  me: {
    id: 'u1',
    email: 'a@example.com',
    nickname: 'Player_with_name_10',
    role: 'player',
    uiLocale: 'en',
  },
  'me/room': ROOM,
  [`rooms/${CODE}`]: ROOM,
  // Seen from outside.
  'rooms/ABCDEFGH': { ...ROOM, code: 'ABCDEFGH', players: ROOM.players.slice(1) },
  [`rooms/${GAME_CODE}`]: { ...ROOM, code: GAME_CODE, status: 'playing' },
  themes: Array.from({ length: 12 }, (_, index) => ({
    id: index + 1,
    titles: TITLES,
    words: { en: 9, ru: 9, uk: 9 },
  })),
};

const GAME_EVENTS = [
  [
    'game:state',
    {
      code: GAME_CODE,
      version: 1,
      status: 'active',
      startedAt: new Date().toISOString(),
      teams: [
        { teamNo: 1, score: 100 },
        { teamNo: 2, score: 100 },
      ],
      players: ROOM.players.map(({ userId }, index) => ({ userId, teamNo: (index % 2) + 1 })),
      round: {
        number: 12,
        teamNo: 1,
        explainerId: 'u1',
        status: 'active',
        endsAt: new Date(Date.now() + 3_600_000).toISOString(),
        remainingMs: null,
        skipsUsed: 0,
      },
      serverTime: new Date().toISOString(),
    },
  ],
  // About the longest the dictionary may have.
  [
    'word:assigned',
    { code: GAME_CODE, number: 12, wordNumber: 1, text: 'Широкоформатная достопримечательность' },
  ],
];

/** As much of Socket.IO's server as a client needs to connect. It answers nothing. */
function serveSocket(socket: WebSocketRoute) {
  const open = { sid: 's', upgrades: [], pingInterval: 60_000, pingTimeout: 60_000 };
  socket.send(`0${JSON.stringify({ ...open, maxPayload: 100_000 })}`);
  socket.onMessage((message) => {
    if (!String(message).startsWith('40/v1/game')) return;
    socket.send('40/v1/game,{"sid":"n"}');
    for (const event of GAME_EVENTS) socket.send(`42/v1/game,${JSON.stringify(event)}`);
  });
}

/** Signs a player in without a backend. */
async function signIn(page: Page) {
  await page.addInitScript(() => localStorage.setItem('alias.signedIn', '1'));
  await page.routeWebSocket(/socket\.io/, serveSocket);
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1/', '');
    return route.fulfill({ json: ANSWERS[path] });
  });
}

/** Every text and control of the pages is on the screen, in every language. */
async function expectFit(page: Page, paths: string[]) {
  for (const language of ['en', 'ru', 'uk']) {
    for (const path of paths) {
      await page.goto(path);
      await page.evaluate((code) => localStorage.setItem('alias.language', code), language);
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      // An answer the app cannot read gives a page that fits too, but the wrong one.
      await expect(page.locator('main').getByRole('alert')).toHaveCount(0);
      if (path.endsWith(GAME_CODE)) await expect(page.getByRole('timer')).toBeVisible();
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);

      const faults = await page.evaluate(() => {
        const found: string[] = [];
        for (const element of document.querySelectorAll(
          'h1, h2, p, li, dd, a, button, input, select, legend, label, textarea',
        )) {
          const box = element.getBoundingClientRect();
          if (box.left < -1 || box.right > innerWidth + 1) {
            found.push(`outside: ${element.textContent}`);
          }
          if (element.matches('h2, p') && element.scrollWidth > element.clientWidth + 1) {
            found.push(`wider than its box: ${element.textContent}`);
          }
          if (element.matches('a, button') && box.height < 40) {
            found.push(`too small: ${element.textContent}`);
          }
        }
        return found;
      });
      expect(faults, `${language} ${path}`).toEqual([]);

      if (path !== '/') continue;
      await page.locator('header button').click();
      for (const item of await page.getByRole('menuitemradio').all()) {
        await expect(item).toBeInViewport({ ratio: 1 });
      }
    }
  }
}

for (const { name, width, height } of SCREENS) {
  test.describe(`${name} screen`, () => {
    test.use({ viewport: { width, height } });

    test("fits a guest's pages", async ({ page }) => {
      await expectFit(page, PATHS);
    });

    test("fits a player's pages", async ({ page }) => {
      await signIn(page);
      await expectFit(page, PLAYER_PATHS);
    });
  });
}

test('keeps the chosen language after a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Interface language' }).click();
  await page.getByRole('menuitemradio', { name: 'Русский' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Скажи иначе/);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page).toHaveTitle('Алиас онлайн: игра в слова для двух команд');
});
