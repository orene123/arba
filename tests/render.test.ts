import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY_BOARDS } from '../src/content/boards.ts';
import { WEEKLY_BOARDS } from '../src/content/weekly.ts';
import { createBoardSession, createDefaultProgress, submitSelection, toggleWordSelection } from '../src/engine.ts';
import { renderApp } from '../src/render.ts';
import { buildShareText, buildWhatsAppShareUrl } from '../src/share.ts';
import type { AppState } from '../src/types.ts';

const NOV_29 = new Date('2026-11-29T10:00:00Z');

describe('render', () => {
  it('renders the library, weekly hero, and publishing links without leaking answers', () => {
    const state: AppState = {
      view: 'library',
      progress: createDefaultProgress(),
      activeBoardId: null,
      toast: null,
      shakeSelection: false,
      shareNotice: null,
    };

    const html = renderApp(state, NOV_29);
    assert.match(html, /ארבע כפול ארבע/);
    assert.match(html, /חידת השבוע #1/);
    assert.match(html, /ספריית החידות/);
    assert.match(html, /ביטאון שירה/);
    assert.match(html, /https:\/\/poetry\.co\.il\/about\/bitaon-shira-publishing\//);
    assert.match(html, /https:\/\/magazine\.poetry\.co\.il\//);
    assert.match(html, /list-manage\.com\/subscribe/);
    // Never leak category titles before solving.
    assert.equal(html.includes(WEEKLY_BOARDS[0]!.groups[3].title), false);
    assert.equal(html.includes(LIBRARY_BOARDS[0]!.groups[3].title), false);
  });

  it('renders the 4x4 play grid and mistake meter', () => {
    const board = LIBRARY_BOARDS[0]!;
    const state: AppState = {
      view: 'play',
      progress: {
        ...createDefaultProgress(),
        activeSession: createBoardSession(board),
      },
      activeBoardId: board.id,
      toast: null,
      shakeSelection: false,
      shareNotice: null,
    };

    const html = renderApp(state, NOV_29);
    assert.match(html, /word-grid/);
    assert.match(html, /טעויות שנותרו/);
    assert.match(html, /ערבוב/);
    assert.equal(html.includes(board.groups[0].words[0]), true);
  });

  it('renders a spoiler-free Hebrew-letter share grid when a board is won', () => {
    const board = WEEKLY_BOARDS[0]!;
    let session = createBoardSession(board);
    for (const group of board.groups) {
      for (const word of group.words) {
        session = toggleWordSelection(session, word);
      }
      session = submitSelection(board, session).session;
    }

    const shareText = buildShareText(board, session);
    assert.match(shareText, /א א א א/);
    assert.match(shareText, /ב ב ב ב/);
    assert.match(shareText, /ג ג ג ג/);
    assert.match(shareText, /ד ד ד ד/);
    assert.equal(/[🟨🟩🟦🟪]/u.test(shareText), false);
    assert.equal(shareText.includes(board.groups[0].title), false);
    assert.match(buildWhatsAppShareUrl(shareText), /^https:\/\/wa\.me\/\?text=/);

    const html = renderApp(
      {
        view: 'play',
        progress: { ...createDefaultProgress(), activeSession: session },
        activeBoardId: board.id,
        toast: null,
        shakeSelection: false,
        shareNotice: null,
      },
      NOV_29,
    );

    assert.match(html, /כל ארבע השכבות פוצחו/);
    assert.match(html, /שיתוף בוואטסאפ/);
    // After the weekly: the other weekly game and a newsletter button.
    assert.match(html, /href="\/find-the-rule\/\?mode=weekly"/);
    assert.match(html, /שלחו לי את החידה הבאה/);
    assert.match(html, /utm_campaign=arba/);
    assert.equal(html.includes(board.groups[3].title), true);
  });

  it('renders the help view', () => {
    const html = renderApp(
      {
        view: 'help',
        progress: createDefaultProgress(),
        activeBoardId: null,
        toast: null,
        shakeSelection: false,
        shareNotice: null,
      },
      NOV_29,
    );
    assert.match(html, /איך משחקים בארבע כפול ארבע/);
  });
});
