import type { GuessedWord } from './game-api.ts';

const STYLES = ['text-sun -rotate-1', 'text-pink rotate-1', 'text-sky -rotate-1'];

/** The words of the round, the newest first: a long list scrolls, and the start stays in sight. */
export function GuessedWords({ words, labelledBy }: { words: GuessedWord[]; labelledBy: string }) {
  return (
    <ul
      aria-labelledby={labelledBy}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Safari scrolls it by the keyboard only so.
      tabIndex={0}
      className="-mx-1 flex max-h-26 flex-wrap gap-x-5 gap-y-1 overflow-x-hidden overflow-y-auto px-1 py-1.5 md:gap-x-7"
    >
      {words
        .map(({ text }, index) => (
          <li
            key={text}
            className={`wall-text text-[1.4rem] leading-tight wrap-anywhere md:text-[2.1rem] ${STYLES[index % STYLES.length]}`}
          >
            {text}
          </li>
        ))
        .toReversed()}
    </ul>
  );
}
