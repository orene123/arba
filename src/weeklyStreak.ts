import type { WeeklyStreak } from './types.ts';

export function createEmptyWeeklyStreak(): WeeklyStreak {
  return { lastIssueNumber: 0, count: 0, best: 0 };
}

export function recordWeeklySolve(
  streak: WeeklyStreak,
  solvedIssueNumber: number,
  liveIssueNumber: number,
): WeeklyStreak {
  if (solvedIssueNumber !== liveIssueNumber) return streak;
  if (streak.lastIssueNumber === solvedIssueNumber) return streak;

  const count = streak.lastIssueNumber === solvedIssueNumber - 1 ? streak.count + 1 : 1;
  return { lastIssueNumber: solvedIssueNumber, count, best: Math.max(streak.best, count) };
}

export function getCurrentWeeklyStreak(streak: WeeklyStreak, liveIssueNumber: number): number {
  const alive = streak.lastIssueNumber === liveIssueNumber || streak.lastIssueNumber === liveIssueNumber - 1;
  return alive ? streak.count : 0;
}

export function isWeeklyStreakAtRisk(streak: WeeklyStreak, liveIssueNumber: number): boolean {
  return streak.count > 0 && streak.lastIssueNumber === liveIssueNumber - 1;
}

export function formatWeeks(count: number): string {
  if (count === 1) return 'שבוע אחד';
  if (count === 2) return 'שבועיים';
  return `${count} שבועות`;
}
