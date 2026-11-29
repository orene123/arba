import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY_BOARDS } from '../src/content/boards.ts';
import { WEEKLY_BOARDS } from '../src/content/weekly.ts';
import { DRAFT_WEEKLY_BOARDS } from '../src/content/weekly-drafts.ts';
import { validateLibraryBoards, validateWeeklyBoards } from '../src/validation.ts';

describe('validation', () => {
  it('accepts all authored library boards', () => {
    assert.deepEqual(validateLibraryBoards(LIBRARY_BOARDS), []);
  });

  it('accepts all authored weekly boards', () => {
    assert.deepEqual(validateWeeklyBoards(WEEKLY_BOARDS, LIBRARY_BOARDS), []);
  });

  it('accepts the draft boards as a continuation of the schedule', () => {
    assert.deepEqual(validateWeeklyBoards([...WEEKLY_BOARDS, ...DRAFT_WEEKLY_BOARDS], LIBRARY_BOARDS), []);
  });

  it('rejects a weekly board scheduled on a non-Sunday', () => {
    const badWeekly = {
      ...WEEKLY_BOARDS[0]!,
      publishAt: '2026-11-30', // Monday
    };
    const issues = validateWeeklyBoards([badWeekly], LIBRARY_BOARDS);
    assert.equal(issues.some((issue) => issue.message.includes('Sunday')), true);
  });

  it('rejects duplicate words on the same board', () => {
    const badBoard = {
      ...LIBRARY_BOARDS[0]!,
      groups: [
        LIBRARY_BOARDS[0]!.groups[0],
        {
          ...LIBRARY_BOARDS[0]!.groups[1],
          words: [
            LIBRARY_BOARDS[0]!.groups[0].words[0],
            LIBRARY_BOARDS[0]!.groups[1].words[1],
            LIBRARY_BOARDS[0]!.groups[1].words[2],
            LIBRARY_BOARDS[0]!.groups[1].words[3],
          ] as [string, string, string, string],
        },
        LIBRARY_BOARDS[0]!.groups[2],
        LIBRARY_BOARDS[0]!.groups[3],
      ] as typeof LIBRARY_BOARDS[0]['groups'],
    };

    const issues = validateLibraryBoards([badBoard, ...LIBRARY_BOARDS.slice(1)]);
    assert.equal(issues.some((issue) => issue.message.includes('Duplicate word')), true);
  });
});
