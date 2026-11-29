import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY_BOARDS } from '../src/content/boards.ts';
import { createBoardSession } from '../src/engine.ts';
import { clearProgress, loadProgress, normalizeProgress, saveProgress } from '../src/persistence.ts';

function createStorage() {
  const data = new Map<string, string>();
  return {
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
    removeItem(key: string) {
      data.delete(key);
    },
  };
}

describe('persistence', () => {
  it('returns defaults when storage is empty', () => {
    const progress = loadProgress(createStorage());
    assert.deepEqual(progress.completedBoardIds, []);
    assert.equal(progress.activeSession, null);
    assert.equal(progress.weeklyStreak.count, 0);
  });

  it('saves and reloads active board progress', () => {
    const storage = createStorage();
    const session = createBoardSession(LIBRARY_BOARDS[0]!);
    saveProgress(
      {
        completedBoardIds: [LIBRARY_BOARDS[0]!.id],
        activeSession: session,
        weeklyStreak: { lastIssueNumber: 1, count: 1, best: 1 },
      },
      storage,
    );

    const reloaded = loadProgress(storage);
    assert.equal(reloaded.activeSession?.boardId, LIBRARY_BOARDS[0]!.id);
    assert.equal(reloaded.weeklyStreak.count, 1);
  });

  it('normalizes invalid payloads safely', () => {
    const normalized = normalizeProgress({
      completedBoardIds: ['a', 'a', 123],
      activeSession: { boardId: 'x', remainingWords: ['א'], selectedWords: ['ב'], mistakesLeft: 99, status: 'bad' },
      weeklyStreak: { lastIssueNumber: -1, count: -2, best: -3 },
    });

    assert.deepEqual(normalized.completedBoardIds, ['a']);
    assert.deepEqual(normalized.activeSession?.selectedWords, []);
    assert.equal(normalized.activeSession?.mistakesLeft, 3);
    assert.equal(normalized.activeSession?.status, 'playing');
    assert.equal(normalized.weeklyStreak.count, 0);
  });

  it('clears stored progress', () => {
    const storage = createStorage();
    saveProgress(
      {
        completedBoardIds: [LIBRARY_BOARDS[0]!.id],
        activeSession: createBoardSession(LIBRARY_BOARDS[0]!),
        weeklyStreak: { lastIssueNumber: 1, count: 1, best: 1 },
      },
      storage,
    );
    const cleared = clearProgress(storage);
    assert.equal(cleared.activeSession, null);
    assert.equal(loadProgress(storage).completedBoardIds.length, 0);
  });
});
