import { chromium, type Browser, type Page } from '@playwright/test';

/**
 * One window to follow the game in: the screens of the four players, live, and the steps of the
 * test. The players themselves are in browsers without a window, at the full size of their devices.
 */

interface Screen {
  nickname: string;
  page: Page;
  isPhone: boolean;
}

export interface Viewer {
  say: (step: string) => Promise<void>;
  /** Under the screen of a player: their part in the game now. */
  label: (nickname: string, text: string) => Promise<void>;
  close: () => Promise<void>;
}

const PAGE = `<!doctype html>
<title>Alias Online: the full game</title>
<style>
  * { box-sizing: border-box; margin: 0 }
  body { display: grid; grid-template-columns: 1fr auto; gap: 14px; height: 100vh; padding: 14px;
    background: #17171a; color: #ebebd3; font: 15px/1.4 system-ui, sans-serif }
  #screens { display: grid; grid-auto-flow: column; gap: 10px 14px; min-width: 0;
    grid-template: repeat(2, minmax(0, 1fr)) / minmax(0, 1fr) }
  figure { display: flex; flex-direction: column; gap: 6px; min-height: 0; min-width: 0 }
  figure.laptop { grid-column: 1 }
  .phone ~ .phone { grid-column: 3 }
  figure.phone { grid-area: 1 / 2 / 3; width: min(20vw, (100vh - 60px) * 390 / 844) }
  .laptop img { flex: 1; min-height: 0; object-fit: contain }
  /* Chrome draws a page at least 500 px wide: a phone is the left part of the picture. */
  .phone img { aspect-ratio: 390 / 844; object-fit: cover; object-position: left }
  figcaption { text-align: center } figcaption b { color: #f5d547 }
  aside { width: 270px; overflow: hidden; display: flex; flex-direction: column;
    justify-content: flex-end }
  li { margin: 7px 0; opacity: .55 } li:last-child { opacity: 1; color: #f5d547; font-weight: 700 }
  ol { padding-left: 24px }
</style>
<div id="screens"></div><aside><ol></ol></aside>`;

export async function openViewer(screens: Screen[]): Promise<Viewer> {
  const browser: Browser = await chromium.launch({
    channel: 'chrome',
    headless: false,
    args: ['--start-maximized'],
  });
  const viewer = await browser.newPage({ viewport: null });
  await viewer.setContent(PAGE);
  // The test goes on when the window is closed.
  const show = async <T>(update: (value: T) => void, value: T) => {
    if (!viewer.isClosed()) await viewer.evaluate(update as never, value).catch(() => undefined);
  };

  for (const { nickname, page, isPhone } of screens) {
    await show(
      ([name, kind]) => {
        const figure = document.createElement('figure');
        figure.id = name;
        figure.className = kind;
        figure.innerHTML = '<img alt=""><figcaption><b></b> <span></span></figcaption>';
        figure.querySelector('b')!.textContent = name;
        document.getElementById('screens')!.append(figure);
      },
      [nickname, isPhone ? 'phone' : 'laptop'] as [string, string],
    );
    // Only the newest frame is worth showing.
    let isBusy = false;
    let next: string | undefined;
    const draw = async () => {
      if (isBusy) return;
      isBusy = true;
      while (next !== undefined) {
        const src = next;
        next = undefined;
        await show(
          ([name, data]) => {
            document.querySelector<HTMLImageElement>(`#${name} img`)!.src = data;
          },
          [nickname, src] as [string, string],
        );
      }
      isBusy = false;
    };
    await page.screencast.start({
      size: { width: 1280, height: 1280 },
      quality: 75,
      onFrame: ({ data }) => {
        next = `data:image/jpeg;base64,${data.toString('base64')}`;
        void draw();
      },
    });
    await page.screencast.showActions({ duration: 400 });
  }

  return {
    say: (step) =>
      show((text) => {
        const item = document.createElement('li');
        item.textContent = text;
        document.querySelector('ol')!.append(item);
      }, step),
    label: (nickname, text) =>
      show(
        ([name, value]) => {
          document.querySelector(`#${name} span`)!.textContent = value;
        },
        [nickname, text] as [string, string],
      ),
    close: () => browser.close(),
  };
}
