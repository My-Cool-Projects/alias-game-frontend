import { expect, test } from '@playwright/test';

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

for (const { name, width, height } of SCREENS) {
  test(`fits the ${name} screen in every language`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const language of ['en', 'ru', 'uk']) {
      for (const path of PATHS) {
        await page.goto(path);
        await page.evaluate((code) => localStorage.setItem('alias.language', code), language);
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await page.evaluate(() => document.fonts.ready);

        const faults = await page.evaluate(() => {
          const found: string[] = [];
          for (const element of document.querySelectorAll('h1, h2, p, li, a, button, input')) {
            const box = element.getBoundingClientRect();
            if (box.left < -1 || box.right > innerWidth + 1) {
              found.push(`outside: ${element.textContent}`);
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
