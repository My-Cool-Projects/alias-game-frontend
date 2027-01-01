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

const PATHS = [
  '/',
  '/rules',
  '/privacy',
  '/nowhere',
  '/login',
  '/register',
  '/forgot',
  '/reset?token=x',
];

const CODE = 'K7P2QX9M';
/** Rooms with a running game by who explains: the player, their team, the other team. */
const GAMES: Record<string, string> = { EXPLA234: 'u1', GUESS234: 'u3', WATCH234: 'u2' };
const PLAYER_PATHS = [
  '/',
  '/create',
  '/profile',
  '/profile/security',
  `/room/${CODE}`,
  '/room/ABCDEFGH',
];
/** Rooms after a round, after the game and in a pause. */
const RESULTS = ['SUMMA234', 'ENDED234', 'PAUSE234'];
const GAME_PATHS = [...Object.keys(GAMES), ...RESULTS].map((code) => `/room/${code}`);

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
  rules: { guessPoints: 1, skipLimit: 3, skipPenalty: 1, streakLength: 5, streakBonus: 1 },
  version: 1,
  players: Array.from({ length: 12 }, (_, index) => ({
    userId: `u${index + 1}`,
    nickname: `Player_with_name_${10 + index}`,
    teamNo: [1, 2, null][index % 3],
  })),
};
const PROFILE = {
  id: 'u1',
  email: 'a.player.with.a.rather.long.address@mail.example.com',
  nickname: 'Player_with_name_10',
  role: 'player',
};
const ANSWERS: Record<string, unknown> = {
  'auth/refresh': { accessToken: 'token' },
  'me/stats': {
    games: 12_345,
    wins: 6000,
    draws: 1,
    losses: 6344,
    wordsGuessed: 123_456,
    wordsExplained: 98_765,
    wordsSkipped: 12_345,
  },
  'me/room': ROOM,
  [`rooms/${CODE}`]: ROOM,
  // Seen from outside.
  'rooms/ABCDEFGH': { ...ROOM, code: 'ABCDEFGH', players: ROOM.players.slice(1) },
  ...Object.fromEntries(
    [...Object.keys(GAMES), ...RESULTS].map((code) => [
      `rooms/${code}`,
      { ...ROOM, code, status: 'playing' },
    ]),
  ),
  themes: Array.from({ length: 12 }, (_, index) => ({
    id: index + 1,
    titles: TITLES,
    words: { en: 9, ru: 9, uk: 9 },
  })),
};

const WORDS = [
  'Маяк',
  'Широкоформатная достопримечательность',
  'Воздушный шар',
  'Якорь',
  'Гирлянда',
];

const gameEvents = (code: string) => [
  [
    'game:state',
    {
      code,
      version: 1,
      status: 'active',
      pausedUntil: null,
      startedAt: new Date().toISOString(),
      teams: [
        { teamNo: 1, score: 100 },
        { teamNo: 2, score: 100 },
      ],
      players: ROOM.players.map(({ userId }, index) => ({
        userId,
        teamNo: (index % 2) + 1,
        left: false,
      })),
      round: {
        number: 12,
        teamNo: GAMES[code] === 'u2' ? 2 : 1,
        explainerId: GAMES[code],
        status: 'active',
        endsAt: new Date(Date.now() + 3_600_000).toISOString(),
        remainingMs: null,
        // Not told to the explainer.
        explainerAwayUntil: new Date(Date.now() + 3_600_000).toISOString(),
        skipsUsed: 0,
      },
      serverTime: new Date().toISOString(),
    },
  ],
  // About the longest the dictionary may have.
  [
    'word:assigned',
    { code, number: 12, wordNumber: 1, text: 'Широкоформатная достопримечательность' },
  ],
  ...WORDS.flatMap((text, index) => [
    [
      'chat:message',
      { ...message(code, 2 * index + 1), kind: 'explanation', text: `${text}? `.repeat(4) },
    ],
    ['chat:message', { ...message(code, 2 * index + 2), kind: 'answer', text }],
    ['word:guessed', { code, number: 12, text, guessedBy: 'u3' }],
  ]),
];

const message = (code: string, id: number) => ({
  code,
  id: `${id}`,
  clientId: `${id}`,
  userId: 'u3',
  number: 12,
});

const resultEvents = (code: string) => {
  // Team 1 explained round 12, the next one is of team 2.
  const [[event, state]] = gameEvents(code) as [[string, { round: object }]];
  const results = ['guessed', 'skipped', 'guessed', 'guessed', 'expired'];
  const paused = {
    ...state,
    status: 'paused',
    pausedUntil: new Date(Date.now() + 180_000).toISOString(),
    players: ROOM.players.map(({ userId }, index) => ({
      userId,
      teamNo: (index % 2) + 1,
      left: index > 1,
    })),
    round: {
      ...state.round,
      explainerId: 'u1',
      status: 'paused',
      endsAt: null,
      remainingMs: 42_000,
    },
  };
  if (code === 'PAUSE234') return [[event, paused]];
  const next = { number: 13, teamNo: 2, explainerId: 'u2', status: 'ready', endsAt: null };
  return [
    [event, { ...state, round: { ...state.round, teamNo: 1, explainerId: 'u1' } }],
    ...(code === 'SUMMA234'
      ? [
          [
            'round:ended',
            {
              code,
              number: 12,
              reason: 'explainerGone',
              teamNo: 1,
              explainerId: 'u1',
              words: WORDS.map((text, index) => ({ text, result: results[index] })),
              points: 2,
            },
          ],
          ['game:state', { ...state, version: 2, round: { ...state.round, ...next } }],
        ]
      : [
          [
            'game:ended',
            {
              code,
              reason: 'score',
              winnerTeam: 1,
              teams: [
                { teamNo: 1, score: 131 },
                { teamNo: 2, score: 127 },
              ],
            },
          ],
        ]),
  ];
};

/** As much of Socket.IO's server as a client needs to connect. It answers nothing. */
function serveSocket(socket: WebSocketRoute, code: string) {
  const open = { sid: 's', upgrades: [], pingInterval: 60_000, pingTimeout: 60_000 };
  socket.send(`0${JSON.stringify({ ...open, maxPayload: 100_000 })}`);
  socket.onMessage((message) => {
    if (!String(message).startsWith('40/v1/game')) return;
    socket.send('40/v1/game,{"sid":"n"}');
    const isResult = RESULTS.includes(code);
    if (!GAMES[code] && !isResult) return;
    for (const event of isResult ? resultEvents(code) : gameEvents(code))
      socket.send(`42/v1/game,${JSON.stringify(event)}`);
  });
}

/** Signs a player in without a backend. */
async function signIn(page: Page, language: string) {
  const profile = { ...PROFILE, uiLocale: language };
  await page.addInitScript(() => localStorage.setItem('alias.signedIn', '1'));
  await page.routeWebSocket(/socket\.io/, (socket) =>
    serveSocket(socket, new URL(page.url()).pathname.replace('/room/', '')),
  );
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1/', '');
    return route.fulfill({ json: path === 'me' ? profile : ANSWERS[path] });
  });
}

/** Every text and control of the pages is on the screen. */
async function expectFit(page: Page, paths: string[], language: string, isPlayer = false) {
  await page.addInitScript((code) => localStorage.setItem('alias.language', code), language);
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // An answer the app cannot read gives a page that fits too, but the wrong one.
    await expect(page.locator('main').getByRole('alert')).toHaveCount(0);
    if (RESULTS.some((code) => path.endsWith(code))) {
      await expect(page.locator('main').locator('a:visible, button:visible')).toHaveCount(
        path.endsWith('SUMMA234') ? 1 : 2,
      );
    }
    if (path === '/profile') await expect(page.locator('main dd')).toHaveCount(6);
    if (GAMES[path.replace('/room/', '')]) {
      await expect(page.getByRole('timer')).toBeVisible();
      await expect(page.getByText('+1')).toHaveCount(WORDS.length);
    }
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);

    const faults = await page.evaluate(() => {
      const found: string[] = [];
      for (const element of document.querySelectorAll(
        'h1, h2, p, li, dt, dd, a, button, input, select, legend, label, textarea',
      )) {
        if (!element.checkVisibility()) continue;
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

    if (path !== '/' || isPlayer) continue;
    await page.locator('header button').click();
    for (const item of await page.getByRole('menuitemradio').all()) {
      await expect(item).toBeInViewport({ ratio: 1 });
    }
  }
}

for (const { name, width, height } of SCREENS) {
  for (const language of ['en', 'ru', 'uk']) {
    test.describe(`${name} screen, ${language}`, () => {
      test.use({ viewport: { width, height } });

      test("fits a guest's pages", async ({ page }) => {
        await expectFit(page, PATHS, language);
      });

      test("fits a player's pages", async ({ page }) => {
        await signIn(page, language);
        await expectFit(page, PLAYER_PATHS, language, true);
      });

      test('fits a running game', async ({ page }) => {
        await signIn(page, language);
        await expectFit(page, GAME_PATHS, language, true);
      });
    });
  }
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
