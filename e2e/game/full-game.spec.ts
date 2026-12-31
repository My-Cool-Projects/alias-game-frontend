import { expect, test, type Locator, type Page } from '@playwright/test';

import { killServer, linkFromEmail, startServer } from './backend.ts';
import { openViewer, type Viewer } from './viewer.ts';
import { WORDS } from './words.ts';

/**
 * Four players in four browsers play a whole game against the real backend: from the registration
 * to the statistics, with a crash of the server in the middle of a round.
 */

const PASSWORD = 'correct horse';
const TARGET = 10;
/** Over the 10 seconds after which the server moves the end of the round by its downtime. */
const DOWNTIME_MS = 12_000;
/** A player may send 5 messages in 5 seconds: nobody types faster than that. */
const TURN_MS = 1100;

const LAPTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };
const PLAYERS = [
  { nickname: 'Anna', team: 1, viewport: LAPTOP },
  { nickname: 'Boris', team: 1, viewport: PHONE },
  { nickname: 'Clara', team: 2, viewport: LAPTOP },
  { nickname: 'David', team: 2, viewport: PHONE },
];

interface Player {
  nickname: string;
  email: string;
  team: number;
  page: Page;
}

type Turn = 'guess' | 'wrong' | 'skip' | 'crash';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const field = (page: Page) => page.getByRole('textbox');
/** The word as the explainer sees it. */
const wordOf = (page: Page) => page.locator('[aria-live=assertive] .sr-only');
const secondsLeft = async (page: Page) => {
  const text = await page.getByRole('timer', { name: 'Time left' }).innerText();
  const [minutes = 0, seconds = 0] = text.trim().split(':').map(Number);
  return minutes * 60 + seconds;
};
const scoreOf = (page: Page, team: number) =>
  page
    .getByRole('region', { name: 'Score' })
    .locator('> div')
    .filter({ hasText: `Team ${team}` })
    .locator('p')
    .first();

test('four players play a game to the end', async ({ browser, headless, baseURL }) => {
  /** `--headed`: someone is watching. */
  const isWatched = !headless;
  let viewer: Viewer | undefined;
  /** Time to see what has happened. */
  const pause = (ms: number) =>
    isWatched ? new Promise((resolve) => setTimeout(resolve, ms)) : undefined;
  const write = async (target: Locator, text: string) => {
    if (isWatched) await target.pressSequentially(text, { delay: 25 });
    else await target.fill(text);
  };
  const step = (name: string, run: () => Promise<void>) =>
    test.step(name, async () => {
      await viewer?.say(name);
      await run();
      await pause(1200);
    });

  const pageErrors: string[] = [];
  const players: Player[] = await Promise.all(
    PLAYERS.map(async ({ nickname, team, viewport }) => {
      const context = await browser.newContext({ viewport, baseURL });
      const page = await context.newPage();
      page.on('pageerror', ({ message }) => pageErrors.push(`${nickname}: ${message}`));
      return { nickname, email: `${nickname.toLowerCase()}@example.com`, team, page };
    }),
  );
  const everyone = (run: (player: Player) => Promise<unknown>) => Promise.all(players.map(run));
  const [anna, ...guests] = players as [Player, ...Player[]];
  if (isWatched) {
    viewer = await openViewer(
      players.map(({ nickname, page }, index) => ({
        nickname,
        page,
        isPhone: PLAYERS[index]?.viewport === PHONE,
      })),
    );
  }

  await step('Everyone registers', () =>
    everyone(async ({ page, nickname, email }) => {
      await page.goto('/register');
      await write(page.getByLabel('Email'), email);
      await write(page.getByLabel('Nickname'), nickname);
      await page.getByRole('checkbox').check();
      await button(page, 'Sign up').click();
      await expect(page.getByText(email)).toBeVisible();
    }).then(() => undefined),
  );

  await step('Everyone opens the link in their email and chooses a password', () =>
    everyone(async ({ page, email }) => {
      await page.goto(await linkFromEmail(email));
      await write(page.getByLabel('New password', { exact: true }), PASSWORD);
      await write(page.getByLabel('New password again'), PASSWORD);
      await button(page, 'Activate the account').click();
      await expect(page.getByText('The account is activated')).toBeVisible();
    }).then(() => undefined),
  );

  await step('Everyone logs in', () =>
    everyone(async ({ page, email }) => {
      await write(page.getByLabel('Email'), email);
      await write(page.getByLabel('Password', { exact: true }), PASSWORD);
      await button(page, 'Log in').click();
      await expect(page.getByRole('heading', { name: 'Join by code' })).toBeVisible();
    }).then(() => undefined),
  );

  let code = '';
  await step(`Anna creates a room: 30 seconds, ${TARGET} points`, async () => {
    const { page } = anna;
    await page.getByRole('link', { name: 'Create a room' }).click();
    await page.getByRole('radio', { name: '30 s' }).check();
    await page.getByLabel('Points to win').fill(String(TARGET));
    await button(page, 'Create the room').click();
    await page.waitForURL(/\/room\/\w{8}$/);
    code = page.url().slice(-8);
  });

  await step(`The others join by the code ${code}`, async () => {
    for (const { page } of guests) {
      await write(page.getByLabel('Room code'), code.toLowerCase());
      await button(page, 'Join the room').click();
      await page.waitForURL(`**/room/${code}`);
    }
    await expect(anna.page.getByText('David')).toBeVisible();
  });

  await step('Two teams of two', async () => {
    for (const { page, team, nickname } of players) {
      await button(page, `Join this team Team ${team}`).click();
      await expect(page.getByText('You are in this team')).toBeVisible();
      await viewer?.label(nickname, `team ${team}`);
    }
  });

  await step('Anna starts the game', async () => {
    const start = button(anna.page, 'Start the game');
    await expect(start).toHaveAttribute('aria-disabled', 'false');
    await start.click();
    await everyone(({ page }) => expect(page.getByRole('timer')).toBeVisible());
  });

  const score: Record<number, number> = { 1: 0, 2: 0 };
  /** Who has explained; what each player has done, for the statistics. */
  const explainers: string[] = [];
  const done: Record<string, { guessed: number; explained: number; skipped: number }> =
    Object.fromEntries(
      PLAYERS.map(({ nickname }) => [nickname, { guessed: 0, explained: 0, skipped: 0 }]),
    );

  const expectScore = () =>
    everyone(async ({ page }) => {
      for (const team of [1, 2]) await expect(scoreOf(page, team)).toHaveText(String(score[team]));
    });

  const crash = async (explainer: Player) => {
    const word = await wordOf(explainer.page).innerText();
    const before = await secondsLeft(explainer.page);
    await viewer?.say('The server crashes in the middle of the round');
    await killServer();
    await everyone(({ page }) => expect(page.getByText('Reconnecting…')).toBeVisible());
    await new Promise((resolve) => setTimeout(resolve, DOWNTIME_MS));
    await viewer?.say('The server is back: the round goes on with the same word');
    await startServer();
    await everyone(({ page }) =>
      expect(page.getByText('Reconnecting…')).toBeHidden({ timeout: 30_000 }),
    );
    await expect(wordOf(explainer.page)).toHaveText(word, { timeout: 20_000 });
    // The downtime is given back: without that, more than 12 seconds would be missing.
    await expect
      .poll(() => secondsLeft(explainer.page), { timeout: 5000 })
      .toBeGreaterThan(before - DOWNTIME_MS / 1000 + 3);
    await expectScore();
  };

  const playRound = async (number: number, turns: Turn[]) => {
    const start = ({ page }: Player) => button(page, 'Start').and(page.getByText(/^Start$/));
    let explainer: Player | undefined;
    await expect
      .poll(async () => {
        for (const player of players) if (await start(player).isVisible()) explainer = player;
        return explainer?.nickname;
      })
      .toBeTruthy();
    if (!explainer) throw new Error('Nobody can start the round');
    const { team, page } = explainer;
    const mate = players.find((player) => player.team === team && player !== explainer)!;
    const rivals = players.filter((player) => player.team !== team);
    expect(explainers, 'nobody explains twice in a circle').not.toContain(explainer.nickname);
    explainers.push(explainer.nickname);
    await viewer?.say(`Round ${number}: ${explainer.nickname} explains to ${mate.nickname}`);
    await viewer?.label(explainer.nickname, `team ${team}, explains`);
    await viewer?.label(mate.nickname, `team ${team}, guesses`);
    for (const { nickname } of rivals) await viewer?.label(nickname, `team ${3 - team}, waits`);

    await start(explainer).click();
    let last = '';
    let streak = 0;
    let hasBonus = false;
    for (const turn of turns) {
      if (turn === 'crash') {
        await crash(explainer);
        continue;
      }
      const isRested = new Promise((resolve) => setTimeout(resolve, TURN_MS));
      await expect(wordOf(page)).not.toHaveText(last);
      const word = await wordOf(page).innerText();
      for (const player of [mate, ...rivals]) {
        expect(await player.page.content(), `${player.nickname} must not get the word`).not.toMatch(
          new RegExp(`\\b${word}\\b`, 'i'),
        );
      }
      for (const rival of rivals) await expect(field(rival.page)).toHaveCount(0);

      if (turn === 'skip') {
        await button(page, /^Skip/).click();
        score[team] = Math.max(0, score[team]! - 1);
        done[explainer.nickname]!.skipped += 1;
        streak = 0;
        last = word;
      } else {
        await write(field(page), WORDS[word]!);
        await field(page).press('Enter');
        await expect(mate.page.getByRole('log')).toContainText(WORDS[word]!);
        await write(field(mate.page), turn === 'wrong' ? 'elephant' : word.toLowerCase());
        await field(mate.page).press('Enter');
        await expect(field(mate.page)).toHaveValue('');
        if (turn === 'guess') {
          score[team]! += 1;
          streak += 1;
          if (streak >= 5 && !hasBonus) {
            hasBonus = true;
            score[team]! += 1;
          }
          done[explainer.nickname]!.explained += 1;
          done[mate.nickname]!.guessed += 1;
          last = word;
        }
      }
      await expectScore();
      await isRested;
    }

    await everyone(({ page: own }) =>
      expect(own.getByRole('heading', { name: `Round ${number} is over` })).toBeVisible({
        timeout: 35_000,
      }),
    );
    await expectScore();
    await pause(2500);
    await everyone(({ page: own }) => button(own, 'Continue').click());
    return team;
  };

  let first = 0;
  // Every team gets the same number of rounds, so the one behind still has its turn after 10 : 6.
  await step('Round 1: guesses, a mistake, a skip and a crash of the server', async () => {
    first = await playRound(1, ['wrong', 'guess', 'skip', 'guess', 'crash', 'guess', 'guess']);
  });
  await step('Round 2: five words in a row bring a bonus', async () => {
    const second = await playRound(2, ['guess', 'guess', 'guess', 'guess', 'guess']);
    expect(second).toBe(3 - first);
  });
  await step(`Round 3: the first team gets ${TARGET} points`, async () => {
    const third = await playRound(3, ['guess', 'guess', 'guess', 'guess', 'guess', 'guess']);
    expect(third).toBe(first);
    expect(score[first]).toBeGreaterThanOrEqual(TARGET);
  });
  await step('Round 4: the other team finishes the circle', async () => {
    await playRound(4, ['guess', 'guess']);
  });

  await step(`Team ${first} wins`, async () => {
    const winners = players.filter(({ team }) => team === first);
    await everyone(async ({ page, team, nickname }) => {
      await expect(page.getByRole('heading', { name: 'The game is over' })).toBeVisible();
      await expect(page.getByText(`Team ${first} won:`)).toContainText(winners[0]!.nickname);
      const title = page.getByRole('main').getByText(team === first ? 'Victory!' : /^Defeat$/);
      await expect(title.first()).toBeVisible();
      await viewer?.label(nickname, team === first ? 'won' : 'lost');
    });
    await expectScore();
    await pause(3000);
  });

  await step('Everyone finds the game in their statistics', () =>
    everyone(async ({ page, team, nickname }) => {
      await page.getByRole('link', { name: 'My statistics' }).click();
      const figure = (label: RegExp) =>
        page
          .locator('dl > div')
          .filter({ has: page.locator('dt', { hasText: label }) })
          .locator('dd');
      await expect(page.getByRole('heading', { name: '1 game' })).toBeVisible();
      await expect(figure(/^wins?$/)).toHaveText(team === first ? '1' : '0');
      const { guessed, explained, skipped } = done[nickname]!;
      await expect(figure(/^guessed$/)).toHaveText(String(guessed));
      await expect(figure(/^explained$/)).toHaveText(String(explained));
      await expect(figure(/^skipped$/)).toHaveText(String(skipped));
    }).then(() => undefined),
  );

  await step('Everyone goes back to the room, ready for another game', () =>
    everyone(async ({ page }) => {
      await page.goto(`/room/${code}`);
      await expect(page.getByText('You are in this team')).toBeVisible();
    }).then(() => undefined),
  );

  expect(pageErrors).toEqual([]);
  await pause(5000);
  await viewer?.close();
});
