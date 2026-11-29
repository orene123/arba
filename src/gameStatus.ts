/**
 * Shared status for the games hub (games.poetry.co.il).
 *
 * All games and the hub share one browser origin, so each game writes a small
 * summary under one shared key. The hub reads it to show "solved this week"
 * badges, and games read each other's entry for the cross-game handoff.
 * The same format is used by every game (find-the-rule, arba, ...).
 */
export const GAMES_STATUS_KEY = 'bitaon-games.status.v1';

export interface GameStatus {
  /** Issue number of the weekly that is live as of `updatedOn`. */
  liveIssue: number;
  /** True if that live weekly is solved. */
  liveSolved: boolean;
  librarySolved: number;
  libraryTotal: number;
  /** Current weekly streak (consecutive live issues solved). */
  streak: number;
  /** Israel date (YYYY-MM-DD) when this entry was written. */
  updatedOn: string;
}

type StatusMap = Record<string, GameStatus>;

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function resolveStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readAllGameStatus(storage: StorageLike | null = resolveStorage()): StatusMap {
  if (!storage) return {};
  try {
    const parsed = JSON.parse(storage.getItem(GAMES_STATUS_KEY) ?? '{}') as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as StatusMap) : {};
  } catch {
    return {};
  }
}

export function readGameStatus(gameId: string, storage: StorageLike | null = resolveStorage()): GameStatus | null {
  return readAllGameStatus(storage)[gameId] ?? null;
}

export function publishGameStatus(
  gameId: string,
  status: GameStatus,
  storage: StorageLike | null = resolveStorage(),
): void {
  if (!storage) return;
  try {
    const all = readAllGameStatus(storage);
    all[gameId] = status;
    storage.setItem(GAMES_STATUS_KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked: the hub simply shows no badge.
  }
}

/** True when the other game's live weekly was solved this same week (on or after `sinceDateKey`). */
export function isSolvedThisWeek(status: GameStatus | null, sinceDateKey: string): boolean {
  return Boolean(status && status.liveSolved && status.updatedOn >= sinceDateKey);
}
