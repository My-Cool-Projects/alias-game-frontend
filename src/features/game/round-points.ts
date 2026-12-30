import type { Room } from '../lobby/rooms-api.ts';
import type { RoundSummary } from './game-api.ts';

export const signed = (points: number) =>
  points > 0 ? `+${points}` : points < 0 ? `−${-points}` : '0';

/**
 * What each word of a round and the streak bonus changed, by the rules of the room: the server only
 * tells the sum. Null when this does not add up to it: then better no numbers than wrong ones.
 */
export function explainPoints(
  { words, points }: RoundSummary,
  scoreAfter: number,
  rules: Room['rules'],
): { words: number[]; bonus: number } | null {
  let score = scoreAfter - points;
  let streak = 0;
  let bonus = 0;
  const changes = words.map(({ result }) => {
    if (result === 'expired') return 0;
    if (result === 'skipped') {
      streak = 0;
      // A score is never below 0.
      const change = 0 - Math.min(rules.skipPenalty, score);
      score += change;
      return change;
    }
    streak += 1;
    score += rules.guessPoints;
    if (bonus === 0 && streak === rules.streakLength) {
      bonus = rules.streakBonus;
      score += bonus;
    }
    return rules.guessPoints;
  });
  return score === scoreAfter ? { words: changes, bonus } : null;
}
