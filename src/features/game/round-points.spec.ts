import { describe, expect, it } from 'vitest';

import { explainPoints } from './round-points.ts';

const rules = { guessPoints: 1, skipLimit: 3, skipPenalty: 1, streakLength: 5, streakBonus: 1 };
type Result = 'guessed' | 'skipped' | 'expired';
const explain = (results: Result[], points: number, after: number) =>
  explainPoints(
    {
      code: 'K7P2QX9M',
      number: 1,
      reason: 'timeUp',
      teamNo: 1,
      explainerId: 'u1',
      words: results.map((result) => ({ text: 'word', result })),
      points,
    },
    after,
    rules,
  );
const five = Array.from({ length: 5 }, (): Result => 'guessed');

describe('explainPoints', () => {
  it('tells what each word changed', () => {
    expect(explain(['guessed', 'skipped', 'guessed', 'expired'], 1, 11)).toEqual({
      words: [1, -1, 1, 0],
      bonus: 0,
    });
  });

  it('takes nothing for a skip at 0', () => {
    expect(explain(['skipped', 'guessed'], 1, 1)).toEqual({ words: [0, 1], bonus: 0 });
  });

  it('gives the bonus for five words in a row, once', () => {
    expect(explain([...five, ...five], 11, 11)?.bonus).toBe(1);
    expect(explain(['guessed', 'skipped', ...five.slice(1)], 4, 20)?.bonus).toBe(0);
  });

  it('gives up when the sum of the server is another one', () => {
    expect(explain(['guessed'], 5, 11)).toBeNull();
  });
});
