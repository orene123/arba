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
} from '../src/engine.ts';

const firstBoard = LIBRARY_BOARDS[0]!;

describe('engine', () => {
  it('starts a board with 16 shuffled words and 4 mistakes', () => {
    const session = createBoardSession(firstBoard);
    assert.equal(session.remainingWords.length, 16);
    assert.equal(session.mistakesLeft, 4);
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
    assert.equal(firstTry.session.mistakesLeft, 3);

    // Submitting the exact same 4 words again must not cost another mistake.
    const dupTry = submitSelection(firstBoard, firstTry.session);
    assert.equal(dupTry.outcome.kind, 'duplicate');
    assert.equal(dupTry.session.mistakesLeft, 3);

    // Exhaust remaining 3 mistakes with distinct wrong guesses.
    session = clearSelection(firstTry.session);
    const badCombos = [
      [g1[0], g1[1], g2[0], g2[1]],
      [g1[0], g1[1], g2[1], g2[2]],
      [g1[0], g1[1], g2[2], g2[3]],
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
