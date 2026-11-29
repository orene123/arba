import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyWeeklyStreak,
  formatWeeks,
  getCurrentWeeklyStreak,
  isWeeklyStreakAtRisk,
  recordWeeklySolve,
} from '../src/weeklyStreak.ts';

describe('weeklyStreak', () => {
  it('increments consecutive live weekly solves and ignores archive solves', () => {
    let streak = createEmptyWeeklyStreak();
    streak = recordWeeklySolve(streak, 1, 1);
    assert.equal(streak.count, 1);
    assert.equal(streak.best, 1);

    // Solving issue 1 again does not double-count.
    streak = recordWeeklySolve(streak, 1, 1);
    assert.equal(streak.count, 1);

    // Solving issue 1 from the archive while issue 2 is live does not count.
    streak = recordWeeklySolve(streak, 1, 2);
    assert.equal(streak.count, 1);
    assert.equal(isWeeklyStreakAtRisk(streak, 2), true);
    assert.equal(getCurrentWeeklyStreak(streak, 2), 1);

    // Solving live issue 2 extends the streak.
    streak = recordWeeklySolve(streak, 2, 2);
    assert.equal(streak.count, 2);
    assert.equal(streak.best, 2);
    assert.equal(isWeeklyStreakAtRisk(streak, 2), false);

    // Missing issue 3 breaks the streak on issue 4.
    assert.equal(getCurrentWeeklyStreak(streak, 4), 0);
    assert.equal(formatWeeks(1), 'שבוע אחד');
    assert.equal(formatWeeks(2), 'שבועיים');
    assert.equal(formatWeeks(3), '3 שבועות');
  });
});
