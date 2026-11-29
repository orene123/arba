import { LIBRARY_BOARDS } from './content/boards.ts';
import { getActiveWeeklyBoard, getIsraelDateKey } from './content/weekly.ts';
import { createDefaultProgress } from './engine.ts';
import { currentTime, IS_DRAFT_PREVIEW, storageKey } from './draftPreview.ts';
import { publishGameStatus } from './gameStatus.ts';
import {
  MAX_MISTAKES,
  type BoardSession,
  type GameProgress,
  type GroupTier,
  type GuessRecord,
  type RuleBonusState,
  type WeeklyStreak,
} from './types.ts';
import { createEmptyWeeklyStreak, getCurrentWeeklyStreak } from './weeklyStreak.ts';

export const GAME_ID = 'arba';

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const PROGRESS_KEY = storageKey('arba.progress.v1');

export function loadProgress(storage: StorageLike | null = resolveStorage()): GameProgress {
  if (!storage) return createDefaultProgress();

  try {
    const raw = storage.getItem(PROGRESS_KEY);
    if (!raw) return createDefaultProgress();
    return normalizeProgress(JSON.parse(raw) as unknown);
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(
  progress: GameProgress,
  storage: StorageLike | null = resolveStorage(),
): GameProgress {
  const normalized = normalizeProgress(progress);
  if (!storage) return normalized;

  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(normalized));
  } catch {
    // Keep runtime state even if storage is unavailable.
  }
  publishHubStatus(normalized, storage);
  return normalized;
}

/** Writes this game's summary for the games hub (see gameStatus.ts). */
export function publishHubStatus(
  progress: GameProgress,
  storage: StorageLike | null = resolveStorage(),
  now: Date = currentTime(),
): void {
  // The test build never writes to the hub: its progress is not real play.
  if (IS_DRAFT_PREVIEW) return;
  const live = getActiveWeeklyBoard(now);
  const liveIssue = live.issueNumber ?? 0;
  publishGameStatus(GAME_ID, {
    liveIssue,
    liveSolved: progress.completedBoardIds.includes(live.id),
    librarySolved: LIBRARY_BOARDS.filter((board) => progress.completedBoardIds.includes(board.id)).length,
    libraryTotal: LIBRARY_BOARDS.length,
    streak: getCurrentWeeklyStreak(progress.weeklyStreak, liveIssue),
    updatedOn: getIsraelDateKey(now),
  }, storage);
}

export function clearProgress(storage: StorageLike | null = resolveStorage()): GameProgress {
  if (storage) {
    try {
      storage.removeItem(PROGRESS_KEY);
    } catch {
      // Ignore storage failures.
    }
  }
  return createDefaultProgress();
}

export function normalizeProgress(input: unknown): GameProgress {
  const fallback = createDefaultProgress();
  if (!input || typeof input !== 'object') return fallback;
  const candidate = input as Record<string, unknown>;

  const completedBoardIds = Array.isArray(candidate.completedBoardIds)
    ? candidate.completedBoardIds.filter((value): value is string => typeof value === 'string')
    : [];

  return {
    completedBoardIds: [...new Set(completedBoardIds)],
    activeSession: normalizeSession(candidate.activeSession),
    weeklyStreak: normalizeWeeklyStreak(candidate.weeklyStreak),
  };
}

function normalizeWeeklyStreak(input: unknown): WeeklyStreak {
  const fallback = createEmptyWeeklyStreak();
  if (!input || typeof input !== 'object') return fallback;
  const candidate = input as Record<string, unknown>;
  const lastIssueNumber = typeof candidate.lastIssueNumber === 'number'
    ? Math.max(0, Math.trunc(candidate.lastIssueNumber))
    : 0;
  const count = typeof candidate.count === 'number' ? Math.max(0, Math.trunc(candidate.count)) : 0;
  const best = typeof candidate.best === 'number' ? Math.max(count, Math.trunc(candidate.best)) : count;
  return { lastIssueNumber, count, best };
}

const RULE_BONUS_STATES: RuleBonusState[] = ['correct', 'wrong'];

function normalizeSession(input: unknown): BoardSession | null {
  if (!input || typeof input !== 'object') return null;
  const candidate = input as Record<string, unknown>;
  if (typeof candidate.boardId !== 'string') return null;

  const remainingWords = Array.isArray(candidate.remainingWords)
    ? candidate.remainingWords.filter((item): item is string => typeof item === 'string')
    : [];
  const selectedWords = Array.isArray(candidate.selectedWords)
    ? candidate.selectedWords
        .filter((item): item is string => typeof item === 'string')
        .filter((item) => remainingWords.includes(item))
        .slice(0, 4)
    : [];
  const solvedGroupIds = Array.isArray(candidate.solvedGroupIds)
    ? [...new Set(candidate.solvedGroupIds.filter((item): item is string => typeof item === 'string'))]
    : [];
  const mistakesLeft = typeof candidate.mistakesLeft === 'number'
    ? Math.max(0, Math.min(MAX_MISTAKES, Math.trunc(candidate.mistakesLeft)))
    : MAX_MISTAKES;
  const status = candidate.status === 'won' || candidate.status === 'lost' ? candidate.status : 'playing';
  const guesses = Array.isArray(candidate.guesses)
    ? candidate.guesses.map(normalizeGuess).filter((item): item is GuessRecord => item !== null)
    : [];

  const ruleBonus = RULE_BONUS_STATES.find((value) => value === candidate.ruleBonus);

  return {
    boardId: candidate.boardId,
    remainingWords,
    selectedWords,
    solvedGroupIds,
    mistakesLeft,
    status,
    guesses,
    ...(ruleBonus ? { ruleBonus } : {}),
  };
}

function normalizeGuess(input: unknown): GuessRecord | null {
  if (!input || typeof input !== 'object') return null;
  const candidate = input as Record<string, unknown>;
  if (!Array.isArray(candidate.words) || candidate.words.length !== 4) return null;
  if (!Array.isArray(candidate.tiers) || candidate.tiers.length !== 4) return null;

  const words = candidate.words.filter((w): w is string => typeof w === 'string');
  const tiers = candidate.tiers.filter(
    (t): t is GroupTier => t === 1 || t === 2 || t === 3 || t === 4,
  );
  if (words.length !== 4 || tiers.length !== 4) return null;

  return {
    words: [words[0]!, words[1]!, words[2]!, words[3]!],
    tiers: [tiers[0]!, tiers[1]!, tiers[2]!, tiers[3]!],
    matchedGroupId: typeof candidate.matchedGroupId === 'string' ? candidate.matchedGroupId : null,
    oneAway: candidate.oneAway === true,
  };
}

function resolveStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
