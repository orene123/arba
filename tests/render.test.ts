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

    const resultState: AppState = {
      view: 'play',
      progress: { ...createDefaultProgress(), activeSession: session },
      activeBoardId: board.id,
      toast: null,
      shakeSelection: false,
      shareNotice: null,
    };
    const html = renderApp(resultState, NOV_29);
    assert.match(html, /rule-bonus-option/);
    assert.equal(html.includes('class="editorial-note"'), false);
    for (const ruleBonus of ['correct', 'wrong'] as const) {
      const answered = renderApp({
        ...resultState,
        progress: { ...resultState.progress, activeSession: { ...session, ruleBonus } },
      }, NOV_29);
      assert.match(answered, /rule-bonus-answer[\s\S]*class="editorial-note"/);
    }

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

  it('uses a fixed status slot, animates only the newest solved layer, and shows two touch share buttons', () => {
    const board = WEEKLY_BOARDS[0]!;
    let session = createBoardSession(board);
    for (const word of board.groups[0].words) session = toggleWordSelection(session, word);
    session = submitSelection(board, session).session;

    const playingHtml = renderApp(
      {
        view: 'play',
        progress: { ...createDefaultProgress(), activeSession: session },
        activeBoardId: board.id,
        toast: { tone: 'warn', text: 'שלוש מהן באותה שכבה. מילה אחת תועה.' },
        shakeSelection: true,
        shareNotice: null,
        lastSolvedGroupId: null,
      },
      NOV_29,
    );
    assert.match(playingHtml, /board-status-slot/);
    assert.match(playingHtml, /toast-banner tone-warn/);
    assert.equal(playingHtml.includes('solved-row layer-1 is-new'), false);

    // Finish the board and verify touch share renders two buttons without wa.me.
    for (const group of board.groups.slice(1)) {
      for (const word of group.words) session = toggleWordSelection(session, word);
      session = submitSelection(board, session).session;
    }
    const touchOutcome = renderApp(
      {
        view: 'play',
        progress: { ...createDefaultProgress(), activeSession: session },
        activeBoardId: board.id,
        toast: null,
        shakeSelection: false,
        shareNotice: null,
        canNativeShare: true,
      },
      NOV_29,
    );
    assert.match(touchOutcome, /data-action="native-share"/);
    assert.match(touchOutcome, /data-action="copy-share"/);
    assert.equal(touchOutcome.includes('wa.me'), false);
  });

  it('keeps the help page compact: the demo video appears only after the reader asks for it', () => {
    const state: AppState = { view: 'help', progress: createDefaultProgress(), activeBoardId: null, toast: null, shakeSelection: false, shareNotice: null };
    const closed = renderApp(state, NOV_29);
    assert.match(closed, /data-action="open-demo"/);
    assert.equal(/<video/.test(closed), false);
    const open = renderApp({ ...state, demoOpen: true }, NOV_29);
    assert.match(open, /<video[^>]*src="[^"]*demo\.mp4\?v=[^"]+"/);
    assert.equal(/\sloop|autoplay/.test(open), false);
  });
});
