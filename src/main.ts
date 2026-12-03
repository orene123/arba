import { currentTime } from './draftPreview.ts';
import './style.css';
import { getActiveWeeklyBoard } from './content/weekly.ts';
import {
  answerRuleBonus,
  clearSelection,
  createBoardSession,
  getBoardById,
  isSessionInSync,
  markBoardCompleted,
  shuffleRemainingWords,
  submitSelection,
  toggleWordSelection,
} from './engine.ts';
import { loadProgress, publishHubStatus, saveProgress } from './persistence.ts';
import { renderApp } from './render.ts';
import { buildShareText, copyShareText, nativeShareText, supportsNativeShare } from './share.ts';
import {
  playGroupSolved,
  playSoftTap,
  playVictoryChord,
  playWrongTone,
  toggleSoundMuted,
} from './sound.ts';
import type { AppState, AppView } from './types.ts';

const appRoot = document.querySelector<HTMLDivElement>('#app');
if (!appRoot) {
  throw new Error('Missing app root');
}
const app = appRoot;

let shuffleCounter = 0;
let state = initializeState();
publishHubStatus(state.progress);
render();

document.addEventListener('click', handleClick);
window.addEventListener('keydown', handleKeyDown);

function initializeState(): AppState {
  const now = currentTime();
  const progress = loadProgress();

  if (isWeeklyDeepLink()) {
    const weekly = getActiveWeeklyBoard(now);
    const existing = progress.activeSession && isSessionInSync(weekly, progress.activeSession)
      ? progress.activeSession
      : createBoardSession(weekly);
    return {
      view: 'play',
      progress: saveProgress({ ...progress, activeSession: existing }),
      activeBoardId: weekly.id,
      toast: null,
      shakeSelection: false,
      shareNotice: null,
      lastSolvedGroupId: null,
      canNativeShare: supportsNativeShare(),
    };
  }

  const savedBoard = progress.activeSession ? getBoardById(progress.activeSession.boardId, now) : null;
  const validSession =
    progress.activeSession && savedBoard && isSessionInSync(savedBoard, progress.activeSession)
      ? progress.activeSession
      : null;

  // Only auto-resume an in-progress board; finished sessions open the library so
  // clicking "לספריית החידות" from the hub doesn't drop returning players on an old result.
  const view: AppView = validSession?.status === 'playing' ? 'play' : 'library';
  return {
    view,
    progress: validSession === progress.activeSession
      ? progress
      : saveProgress({ ...progress, activeSession: null }),
    activeBoardId: validSession?.boardId ?? null,
    toast: null,
    shakeSelection: false,
    shareNotice: null,
    lastSolvedGroupId: null,
    canNativeShare: supportsNativeShare(),
  };
}

function isWeeklyDeepLink(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'weekly' || window.location.hash === '#weekly';
  } catch {
    return false;
  }
}

function render(): void {
  app.innerHTML = renderApp(state);
}

function handleClick(event: MouseEvent): void {
  const target = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('[data-action]') : null;
  const action = target?.dataset.action;
  if (!action) return;

  if (action === 'test-reset') {
    try {
      for (const key of Object.keys(window.localStorage)) {
        if (key.startsWith('test-build.')) window.localStorage.removeItem(key);
      }
    } catch {
      // Storage blocked: nothing to reset.
    }
    window.location.reload();
    return;
  }
  if (action === 'toggle-sound') {
    toggleSoundMuted();
  } else if (action === 'nav-library') {
    playSoftTap();
    state = { ...state, view: 'library', toast: null, shakeSelection: false, shareNotice: null, lastSolvedGroupId: null };
  } else if (action === 'nav-help') {
    playSoftTap();
    state = { ...state, view: 'help', toast: null, shakeSelection: false, shareNotice: null, lastSolvedGroupId: null, demoOpen: false };
  } else if (action === 'open-demo') {
    // Swap the one-line button for the video and start it inside this tap, so browsers allow playback.
    playSoftTap();
    state = { ...state, demoOpen: true };
    render();
    void app.querySelector<HTMLVideoElement>('.demo-video video')?.play().catch(() => {});
    return;
  } else if (action === 'start-weekly') {
    playSoftTap();
    const weekly = getActiveWeeklyBoard();
    startBoard(weekly.id);
  } else if (action === 'start-board' || action === 'continue-board') {
    const boardId = target.dataset.boardId;
    if (!boardId) return;
    playSoftTap();
    if (action === 'continue-board' && state.progress.activeSession?.boardId === boardId) {
      state = { ...state, view: 'play', activeBoardId: boardId, toast: null, shakeSelection: false, shareNotice: null, lastSolvedGroupId: null };
      scrollToTop();
    } else {
      startBoard(boardId);
    }
  } else if (action === 'toggle-word') {
    const word = target.dataset.word;
    if (!word || !state.progress.activeSession) return;
    playSoftTap();
    const nextSession = toggleWordSelection(state.progress.activeSession, word);
    state = {
      ...state,
      toast: null,
      shakeSelection: false,
      lastSolvedGroupId: null,
      progress: saveProgress({ ...state.progress, activeSession: nextSession }),
    };
  } else if (action === 'clear-selection') {
    if (!state.progress.activeSession) return;
    playSoftTap();
    const nextSession = clearSelection(state.progress.activeSession);
    state = {
      ...state,
      toast: null,
      shakeSelection: false,
      lastSolvedGroupId: null,
      progress: saveProgress({ ...state.progress, activeSession: nextSession }),
    };
  } else if (action === 'shuffle-words') {
    if (!state.progress.activeSession) return;
    playSoftTap();
    shuffleCounter += 1;
    const nextSession = shuffleRemainingWords(state.progress.activeSession, String(shuffleCounter));
    state = {
      ...state,
      toast: null,
      shakeSelection: false,
      lastSolvedGroupId: null,
      progress: saveProgress({ ...state.progress, activeSession: nextSession }),
    };
  } else if (action === 'submit-selection') {
    handleSubmit();
  } else if (action === 'reveal-solution') {
    playSoftTap();
    state = { ...state, lossPause: null, toast: null, shakeSelection: false };
    scrollToTop();
  } else if (action === 'rule-bonus-pick') {
    const session = state.progress.activeSession;
    const board = session ? getBoardById(session.boardId) : null;
    const choice = target.dataset.choice;
    if (!session || !board || !choice) return;
    const nextSession = answerRuleBonus(board, session, choice);
    if (nextSession === session) return;
    if (nextSession.ruleBonus === 'correct') playGroupSolved(4);
    else playWrongTone();
    state = {
      ...state,
      shareNotice: null,
      progress: saveProgress({ ...state.progress, activeSession: nextSession }),
    };
  } else if (action === 'copy-share') {
    void handleCopyShare();
    return;
  } else if (action === 'native-share') {
    void handleNativeShare();
    return;
  }

  render();
}

function handleKeyDown(event: KeyboardEvent): void {
  if (state.view !== 'play' || !state.progress.activeSession || state.progress.activeSession.status !== 'playing') {
    return;
  }
  if (event.key === 'Enter' && state.progress.activeSession.selectedWords.length === 4) {
    event.preventDefault();
    handleSubmit();
    render();
  } else if (event.key === 'Escape' && state.progress.activeSession.selectedWords.length > 0) {
    event.preventDefault();
    const nextSession = clearSelection(state.progress.activeSession);
    state = {
      ...state,
      toast: null,
      shakeSelection: false,
      progress: saveProgress({ ...state.progress, activeSession: nextSession }),
    };
    render();
  }
}

function scrollToTop(): void {
  try {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch {
    // Ignore in environments without scrollTo.
  }
}

function startBoard(boardId: string): void {
  const board = getBoardById(boardId);
  if (!board) return;
  const session = createBoardSession(board);
  state = {
    ...state,
    view: 'play',
    activeBoardId: board.id,
    toast: null,
    shakeSelection: false,
    shareNotice: null,
    lastSolvedGroupId: null,
    lossPause: null,
    progress: saveProgress({ ...state.progress, activeSession: session }),
  };
  scrollToTop();
}

function handleSubmit(): void {
  const session = state.progress.activeSession;
  if (!session || session.status !== 'playing') return;
  const board = getBoardById(session.boardId);
  if (!board) return;

  const { session: nextSession, outcome } = submitSelection(board, session);

  if (outcome.kind === 'incomplete') return;

  if (outcome.kind === 'duplicate') {
    state = {
      ...state,
      toast: { tone: 'info', text: 'כבר ניסיתם את ארבע המילים האלה.' },
      shakeSelection: true,
    };
    return;
  }

  let progress = { ...state.progress, activeSession: nextSession };

  if (outcome.kind === 'solved') {
    if (outcome.won) {
      playVictoryChord();
      progress = { ...markBoardCompleted(progress, board), activeSession: nextSession };
      scrollToTop();
    } else {
      playGroupSolved(nextSession.solvedGroupIds.length);
    }
    state = {
      ...state,
      progress: saveProgress(progress),
      toast: outcome.won
        ? null
        : { tone: 'good', text: `מצוין! "${outcome.group.title}"` },
      shakeSelection: false,
      lastSolvedGroupId: outcome.group.id,
    };
    return;
  }

  playWrongTone();
  const toastText = outcome.lost
    ? outcome.kind === 'one-away'
      ? 'שלוש מהן באותה שכבה, אבל זו הייתה הטעות השלישית.'
      : 'לא בדיוק, וזו הייתה הטעות השלישית.'
    : outcome.kind === 'one-away'
      ? 'שלוש מהן באותה שכבה. מילה אחת תועה.'
      : 'לא בדיוק — נסו חיבור אחר.';

  state = {
    ...state,
    progress: saveProgress(progress),
    toast: { tone: 'warn', text: toastText },
    shakeSelection: true,
    lastSolvedGroupId: null,
    // Keep the board on screen for a moment; the solution opens on request.
    lossPause: outcome.lost
      ? { boardId: session.boardId, words: [...session.remainingWords], selected: [...session.selectedWords] }
      : null,
  };
}

async function handleCopyShare(): Promise<void> {
  const session = state.progress.activeSession;
  if (!session) return;
  const board = getBoardById(session.boardId);
  if (!board) return;

  const copied = await copyShareText(buildShareText(board, session));
  state = {
    ...state,
    shareNotice: copied
      ? 'התוצאה הועתקה — אפשר להדביק בוואטסאפ או בפייסבוק.'
      : 'לא הצלחנו להעתיק אוטומטית; אפשר לשתף דרך וואטסאפ.',
  };
  render();
}

async function handleNativeShare(): Promise<void> {
  const session = state.progress.activeSession;
  if (!session) return;
  const board = getBoardById(session.boardId);
  if (!board) return;

  const result = await nativeShareText(buildShareText(board, session));
  if (result === 'failed') {
    await handleCopyShare();
  }
}
