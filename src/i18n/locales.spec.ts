import { describe, expect, it } from 'vitest';

import { LANGUAGES } from './languages.ts';
import { en } from './locales/en.ts';

/** Every text with its path. The types check the keys, but neither empty texts nor list lengths. */
function texts(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([key, child]) => texts(child, `${path}.${key}`));
}

describe.each(LANGUAGES)('$name', ({ translation }) => {
  it('has every text of the English version', () => {
    expect(texts(translation).map(([path]) => path)).toEqual(texts(en).map(([path]) => path));
    expect(texts(translation).filter(([, text]) => !text.trim())).toEqual([]);
  });

  it('does not break the game rules in its example', () => {
    const { word, firstHint, secondHint, rightAnswer } = translation.landing.example;
    expect(rightAnswer.toLowerCase()).toBe(word.toLowerCase());
    expect(`${firstHint} ${secondHint}`.toLowerCase()).not.toMatch(/sun|flower|сол?н/);
  });
});
