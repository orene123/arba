import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY_BOARDS } from '../src/content/boards.ts';
import { WEEKLY_BOARDS, getActiveWeeklyBoard, getPublishedWeeklyBoards } from '../src/content/weekly.ts';
import {
  clearSelection,
  createBoardSession,
  createDefaultProgress,
  markBoardCompleted,
  shuffleRemainingWords,
  submitSelection,
  toggleWordSelection,
  isSessionInSync,
  answerRuleBonus,
  getRuleBonusGroup,
  getRuleBonusOptions,
} from '../src/engine.ts';
import type { BoardSession } from '../src/types.ts';

const firstBoard = LIBRARY_BOARDS[0]!;

describe('engine', () => {
  it('starts a board with 16 shuffled words and 3 mistakes', () => {
    const session = createBoardSession(firstBoard);
    assert.equal(session.remainingWords.length, 16);
    assert.equal(session.mistakesLeft, 3);
    assert.equal(session.status, 'playing');
  });

  it('caps selection at 4 words and toggles cleanly', () => {
    let session = createBoardSession(firstBoard);
    for (let i = 0; i < 5; i += 1) {
      session = toggleWordSelection(session, session.remainingWords[i]!);
    }
    assert.equal(session.selectedWords.length, 4);

    session = toggleWordSelection(session, session.selectedWords[0]!);
    assert.equal(session.selectedWords.length, 3);

    session = clearSelection(session);
    assert.equal(session.selectedWords.length, 0);
  });

  it('detects one-away guesses, protects against duplicate guesses, and reveals on loss', () => {
    let session = createBoardSession(firstBoard);
    const g1 = firstBoard.groups[0].words;
    const g2 = firstBoard.groups[1].words;

    const oneAwayPick = [g1[0], g1[1], g1[2], g2[0]];
    for (const w of oneAwayPick) session = toggleWordSelection(session, w);

    const firstTry = submitSelection(firstBoard, session);
    assert.equal(firstTry.outcome.kind, 'one-away');
    assert.equal(firstTry.session.mistakesLeft, 2);

    // Submitting the exact same 4 words again must not cost another mistake.
    const dupTry = submitSelection(firstBoard, firstTry.session);
    assert.equal(dupTry.outcome.kind, 'duplicate');
    assert.equal(dupTry.session.mistakesLeft, 2);

    // Exhaust the remaining 2 mistakes with distinct wrong guesses.
    session = clearSelection(firstTry.session);
    const badCombos = [
      [g1[0], g1[1], g2[0], g2[1]],
      [g1[0], g1[1], g2[1], g2[2]],
    ];
    for (const combo of badCombos) {
      session = clearSelection(session);
      for (const w of combo) session = toggleWordSelection(session, w);
      session = submitSelection(firstBoard, session).session;
    }

    assert.equal(session.mistakesLeft, 0);
    assert.equal(session.status, 'lost');
    assert.equal(session.remainingWords.length, 0);
  });

  it('solves all four groups and marks the board won', () => {
    let session = createBoardSession(firstBoard);
    for (const group of firstBoard.groups) {
      for (const w of group.words) {
        session = toggleWordSelection(session, w);
      }
      const res = submitSelection(firstBoard, session);
      assert.equal(res.outcome.kind, 'solved');
      session = res.session;
    }

    assert.equal(session.status, 'won');
    assert.equal(session.solvedGroupIds.length, 4);
    assert.equal(session.remainingWords.length, 0);
  });

  it('shuffles remaining words without losing any word', () => {
    const session = createBoardSession(firstBoard);
    const shuffled = shuffleRemainingWords(session, '1');
    assert.deepEqual([...shuffled.remainingWords].sort(), [...session.remainingWords].sort());
  });

  it('schedules weekly boards by Israel Sunday date and tracks weekly streak', () => {
    const dec1 = new Date('2026-12-01T10:00:00Z');
    assert.equal(getPublishedWeeklyBoards(dec1, WEEKLY_BOARDS).length, 1);
    assert.equal(getActiveWeeklyBoard(dec1, WEEKLY_BOARDS).issueNumber, 1);

    const dec8 = new Date('2026-12-08T10:00:00Z');
    assert.equal(getPublishedWeeklyBoards(dec8, WEEKLY_BOARDS).length, 2);
    assert.equal(getActiveWeeklyBoard(dec8, WEEKLY_BOARDS).issueNumber, 2);

    const progress = markBoardCompleted(createDefaultProgress(), WEEKLY_BOARDS[0]!, dec1);
    assert.equal(progress.weeklyStreak.count, 1);
    const nextProgress = markBoardCompleted(progress, WEEKLY_BOARDS[1]!, dec8);
    assert.equal(nextProgress.weeklyStreak.count, 2);
  });
});

describe('saved sessions after a board edit', () => {
  const board = WEEKLY_BOARDS[0]!;

  it('keeps a session that matches the board', () => {
    assert.equal(isSessionInSync(board, createBoardSession(board)), true);
  });

  it('drops an in-progress session holding a word the board no longer has', () => {
    const session = createBoardSession(board);
    const stale = { ...session, remainingWords: [...session.remainingWords.slice(1), 'מילה-ישנה'] };
    assert.equal(isSessionInSync(board, stale), false);
  });

  it('drops a session pointing at a group that no longer exists', () => {
    const session = { ...createBoardSession(board), solvedGroupIds: ['no-such-group'] };
    assert.equal(isSessionInSync(board, session), false);
  });
});

describe('guess-the-rule bonus', () => {
  const board = WEEKLY_BOARDS[0]!;

  function solvedBoard(): BoardSession {
    let session = createBoardSession(board);
    for (const group of board.groups) {
      for (const word of group.words) session = toggleWordSelection(session, word);
      session = submitSelection(board, session).session;
    }
    return session;
  }

  it('asks about the last layer solved, with its real rule among three options', () => {
    const session = solvedBoard();
    const group = getRuleBonusGroup(board, session, true);
    assert.equal(group?.id, board.groups[3]!.id);
    const options = getRuleBonusOptions(board, group!);
    assert.equal(options.length, 3);
    assert.equal(options.includes(group!.title), true);
    assert.deepEqual(getRuleBonusOptions(board, group!), options);
  });

  it('is not offered while playing, after a loss, or when switched off', () => {
    assert.equal(getRuleBonusGroup(board, createBoardSession(board), true), null);
    assert.equal(getRuleBonusGroup(board, { ...solvedBoard(), status: 'lost' }, true), null);
    assert.equal(getRuleBonusGroup(board, solvedBoard(), false), null);
  });

  it('marks the real rule correct and a decoy wrong, once', () => {
    const session = solvedBoard();
    const group = getRuleBonusGroup(board, session, true)!;
    const decoy = getRuleBonusOptions(board, group).find((option) => option !== group.title)!;
    const right = answerRuleBonus(board, session, group.title, true);
    assert.equal(right.ruleBonus, 'correct');
    assert.equal(answerRuleBonus(board, right, decoy, true).ruleBonus, 'correct');
    assert.equal(answerRuleBonus(board, session, decoy, true).ruleBonus, 'wrong');
    assert.equal(answerRuleBonus(board, session, 'not an option', true).ruleBonus, undefined);
  });
});
