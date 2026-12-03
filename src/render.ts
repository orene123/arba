import { getPublisherConfig } from './config/publisher.ts';
import { LIBRARY_BOARDS } from './content/boards.ts';
import {
  WEEKLY_BOARDS,
  getIsraelDateKey,
  formatNextSundayCountdown,
  getActiveWeeklyBoard,
  getArchiveWeeklyBoards,
  getWeekStartKey,
} from './content/weekly.ts';
import { isSolvedThisWeek, readGameStatus } from './gameStatus.ts';
import {
  getBoardById,
  getNextLibraryBoard,
  getSolvedGroups,
  getRuleBonusGroup,
  getRuleBonusOptions,
  getUnsolvedGroups,
} from './engine.ts';
import { buildShareText, buildWhatsAppShareUrl, supportsNativeShare } from './share.ts';
import { isSoundMuted } from './sound.ts';
import {
  GROUP_SIZE,
  MAX_MISTAKES,
  type AppState,
  type BoardDefinition,
  type BoardSession,
  type GroupTier,
  type WordGroup,
} from './types.ts';
import { currentTime, getPreviewDateKey, IS_DRAFT_PREVIEW } from './draftPreview.ts';
import { cx, escapeHtml } from './utils.ts';
import { formatWeeks, getCurrentWeeklyStreak, isWeeklyStreakAtRisk } from './weeklyStreak.ts';

const TIER_CLASS: Record<GroupTier, string> = {
  1: 'layer-1',
  2: 'layer-2',
  3: 'layer-3',
  4: 'layer-4',
};

const TIER_LABEL: Record<GroupTier, string> = {
  1: 'שכבה ראשונה',
  2: 'שכבה שנייה',
  3: 'שכבה שלישית',
  4: 'שכבה רביעית',
};

export function renderApp(state: AppState, now: Date = currentTime()): string {
  return `
    ${IS_DRAFT_PREVIEW ? renderTestBar() : ''}
    <div class="app-shell">
      ${renderHeader(state)}
      <main class="main-layout">
        ${state.view === 'help' ? renderHelp(state) : renderLibraryOrPlay(state, now)}
      </main>
      <footer class="site-footer">
        <p>© ${new Date().getFullYear()} ביטאון שירה. כל הזכויות שמורות.</p>
        <div><a dir="ltr" href="mailto:bitaon@poetry.co.il">bitaon@poetry.co.il</a></div>
      </footer>
    </div>
  `;
}

function getLogoMarkup(size: number): string {
  const baseUrl = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  const src = `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}bitaon-logo.png`;
  return `<img class="bitaon-logo" src="${escapeHtml(src)}" alt="ביטאון שירה" width="${size}" height="${size}" />`;
}

/** Test build only: which date is simulated, and a switch to each scheduled Sunday. */
function renderTestBar(): string {
  const chosen = getPreviewDateKey();
  const shown = chosen ?? getIsraelDateKey(new Date());
  const label = (date: string) => {
    const [, month, day] = date.split('-');
    return `${Number(day)}.${Number(month)}`;
  };
  return `
    <aside class="test-bar" role="note">
      <strong>גרסת בדיקה</strong>
      <span>כוללת טיוטות שלא פורסמו. ההתקדמות כאן נפרדת מהמשחק האמיתי.</span>
      <span class="test-bar-date">התאריך המדומה: ${escapeHtml(label(shown))}${chosen ? '' : ' (היום)'}</span>
      <nav class="test-bar-dates" aria-label="מעבר לתאריך">
        ${WEEKLY_BOARDS.map((board) => {
          const date = board.publishAt ?? '';
          return `<a class="${cx('test-date', date === shown && 'is-current')}" href="?date=${date}&amp;mode=weekly">#${board.issueNumber ?? ''} · ${escapeHtml(label(date))}</a>`;
        }).join('')}
        <button class="test-reset" data-action="test-reset" type="button">איפוס התקדמות הבדיקה</button>
      </nav>
    </aside>
  `;
}

function renderHeader(state: AppState): string {
  const config = getPublisherConfig();
  const completedCount = LIBRARY_BOARDS.filter((board) => state.progress.completedBoardIds.includes(board.id)).length;
  const muted = isSoundMuted();

  return `
    <header class="topbar">
      <div class="brand-cluster">
        <button class="brand-link" data-action="nav-library" type="button">
          ${getLogoMarkup(46)}
          <span class="brand-text">
            <span class="brand-press">${escapeHtml(config.pressName)}</span>
            <strong>ארבע כפול ארבע</strong>
          </span>
        </button>
      </div>

      <nav class="nav-row" aria-label="ניווט ראשי">
        <a class="nav-link" href="${escapeHtml(config.hubUrl)}">לכל המשחקים</a>
        <button class="${cx('nav-button', state.view === 'library' && 'active')}" data-action="nav-library" type="button">כל החידות</button>
        <button class="${cx('nav-button', state.view === 'help' && 'active')}" data-action="nav-help" type="button">איך משחקים?</button>
        <button
          class="sound-toggle"
          data-action="toggle-sound"
          type="button"
          aria-label="${muted ? 'הפעלת צלילים' : 'השתקת צלילים'}"
          title="${muted ? 'הפעלת צלילים' : 'השתקת צלילים'}"
        >${muted ? '🔇' : '🔊'}</button>
        <span class="progress-badge" aria-label="חידות שפוצחו">${completedCount}/${LIBRARY_BOARDS.length}</span>
      </nav>
    </header>
  `;
}

function renderLibraryOrPlay(state: AppState, now: Date): string {
  if (state.view === 'play' && state.progress.activeSession) {
    const activeBoard = getBoardById(state.progress.activeSession.boardId, now);
    if (activeBoard) return renderPlayView(state, activeBoard, state.progress.activeSession, now);
  }
  return renderLibrary(state, now);
}

function renderLibrary(state: AppState, now: Date): string {
  const config = getPublisherConfig();
  const weekly = getActiveWeeklyBoard(now);
  const archive = getArchiveWeeklyBoards(now);
  const weeklyDone = state.progress.completedBoardIds.includes(weekly.id);
  const liveIssue = weekly.issueNumber ?? 1;
  const currentStreak = getCurrentWeeklyStreak(state.progress.weeklyStreak, liveIssue);
  const streakAtRisk = isWeeklyStreakAtRisk(state.progress.weeklyStreak, liveIssue);
  const allLibraryDone = LIBRARY_BOARDS.every((board) => state.progress.completedBoardIds.includes(board.id));

  return `
    <section class="library-layout">
      <article class="weekly-hero">
        <div class="weekly-art" aria-hidden="true">
          <div class="mini-grid">
            <span class="m l1"></span><span class="m l1"></span><span class="m l3"></span><span class="m l4"></span>
            <span class="m l2"></span><span class="m l3"></span><span class="m l1"></span><span class="m l2"></span>
            <span class="m l4"></span><span class="m l2"></span><span class="m l4"></span><span class="m l3"></span>
            <span class="m l3"></span><span class="m l4"></span><span class="m l1"></span><span class="m l2"></span>
          </div>
        </div>

        <div class="weekly-copy">
          <div class="weekly-pills">
            <span class="weekly-tag">${escapeHtml(weekly.publishDateLabel ?? 'חידת השבוע')}</span>
            <span class="weekly-press">${escapeHtml(config.pressName)}</span>
            ${weeklyDone ? '<span class="weekly-done">✓ פוצחה השבוע</span>' : ''}
            ${currentStreak > 0 ? `<span class="streak-tag">רצף: ${escapeHtml(formatWeeks(currentStreak))}</span>` : ''}
          </div>
          <h1>${escapeHtml(weekly.title)}</h1>
          <p class="weekly-lead">16 מילים בעברית, 4 שכבות סמויות של 4 מילים, ו־3 טעויות מותרות. חידה חדשה בכל יום ראשון.</p>
          ${streakAtRisk ? '<p class="streak-nudge">פתרו את חידת השבוע כדי לשמור על הרצף השבועי שלכם.</p>' : ''}

          <div class="action-row">
            <button class="btn btn-gold" data-action="start-weekly" type="button">
              ${weeklyDone ? 'שחקו שוב בחידת השבוע' : 'לחידת השבוע ←'}
            </button>
          </div>
        </div>
      </article>

      ${allLibraryDone
        ? `<section class="all-done-banner">
            <strong>פיצחתם את כל ${LIBRARY_BOARDS.length} חידות הספרייה!</strong>
            <span>${escapeHtml(formatNextSundayCountdown(now))}</span>
          </section>`
        : ''}

      ${archive.length > 0
        ? `<section class="section-block">
            <div class="section-head">
              <h2>ארכיון חידות השבוע</h2>
              <p>גיליונות קודמים מכתב העת והניוזלטר השבועי.</p>
            </div>
            <div class="boards-grid">
              ${archive.map((board) => renderBoardCard(state, board)).join('')}
            </div>
          </section>`
        : ''}

      <section class="section-block">
        <div class="section-head">
          <h2>ספריית החידות</h2>
          <p>שמונה לוחות עבריים — משירה ודימויים ועד ניקוד, שורשים וצירופים. בחרו כל חידה והתחילו מיד.</p>
        </div>

        <div class="boards-grid">
          ${LIBRARY_BOARDS.map((board) => renderBoardCard(state, board)).join('')}
        </div>
      </section>

      ${renderEcosystemCard('library')}
    </section>
  `;
}

function renderBoardCard(state: AppState, board: BoardDefinition): string {
  const completed = state.progress.completedBoardIds.includes(board.id);
  const isActive =
    state.progress.activeSession?.boardId === board.id &&
    state.progress.activeSession.status === 'playing';
  const action = isActive ? 'continue-board' : 'start-board';
  const label = board.isWeekly
    ? (board.publishDateLabel ?? 'ארכיון שבועי')
    : `חידה ${board.order}`;

  return `
    <button
      class="${cx('board-card', completed && 'is-done', isActive && 'is-active')}"
      data-action="${action}"
      data-board-id="${board.id}"
      type="button"
    >
      <div class="board-card-top">
        <span class="board-card-num">${escapeHtml(label)}</span>
        <span class="board-card-badge">${completed ? '✓ פוצחה' : escapeHtml(board.difficultyLabel)}</span>
      </div>
      <h3>${escapeHtml(board.title)}</h3>
      <div class="board-card-dots" aria-hidden="true">
        <span class="dot-t1"></span><span class="dot-t2"></span><span class="dot-t3"></span><span class="dot-t4"></span>
      </div>
      <span class="board-card-cta">${isActive ? 'ממשיכים ←' : completed ? 'שחקו שוב ←' : 'לפצח ←'}</span>
    </button>
  `;
}

function renderPlayView(
  state: AppState,
  board: BoardDefinition,
  session: BoardSession,
  now: Date,
): string {
  const solvedGroups = getSolvedGroups(board, session);
  const lossPause = session.status === 'lost' && state.lossPause?.boardId === session.boardId ? state.lossPause : null;
  const unsolvedGroups = session.status === 'lost' && !lossPause ? getUnsolvedGroups(board, session) : [];
  const bonusGroup = getRuleBonusGroup(board, session);
  const hiddenTitleId = bonusGroup && !session.ruleBonus ? bonusGroup.id : null;
  const nextBoard = !board.isWeekly
    ? getNextLibraryBoard(board.id)
    : (LIBRARY_BOARDS.find((item) => !state.progress.completedBoardIds.includes(item.id)) ?? null);
  const boardKicker = board.isWeekly
    ? (board.publishDateLabel ?? 'חידת השבוע')
    : `חידה ${board.order} · ${board.difficultyLabel}`;
  const selectedCount = session.selectedWords.length;

  return `
    <section class="play-layout">
      <div class="play-nav">
        <button class="back-btn" data-action="nav-library" type="button">→ לכל החידות</button>
        <div class="mistakes-meter" aria-label="טעויות שנותרו: ${session.mistakesLeft} מתוך ${MAX_MISTAKES}">
          <span class="mistakes-label">טעויות שנותרו</span>
          <div class="mistakes-dots">
            ${Array.from({ length: MAX_MISTAKES }, (_, index) =>
              `<span class="${cx('mistake-dot', index < session.mistakesLeft && 'alive')}"></span>`,
            ).join('')}
          </div>
        </div>
      </div>

      <article class="board-stage">
        <header class="board-header">
          <span class="board-kicker">${escapeHtml(boardKicker)}</span>
          <h2>${escapeHtml(board.title)}</h2>
        </header>

        ${session.status === 'playing' || lossPause
          ? `<div class="board-status-slot" aria-live="polite">
              ${state.toast
                ? `<div class="${cx('toast-banner', `tone-${state.toast.tone}`)}" role="status">${escapeHtml(state.toast.text)}</div>`
                : '<p class="board-instruction">גלו את ארבע השכבות: בכל אחת ארבע מילים עם מכנה משותף.</p>'}
            </div>`
          : ''}

        ${solvedGroups.length > 0
          ? `<div class="solved-stack">
              ${solvedGroups.map((group) => renderSolvedBanner(group, false, group.id === hiddenTitleId, group.id === state.lastSolvedGroupId)).join('')}
            </div>`
          : ''}

        ${unsolvedGroups.length > 0
          ? `<div class="solved-stack revealed-stack">
              ${unsolvedGroups.map((group) => renderSolvedBanner(group, true, false, true)).join('')}
            </div>`
          : ''}

        ${session.status === 'playing'
          ? `<div class="word-grid" role="group" aria-label="לוח 16 מילים">
              ${session.remainingWords.map((word) => {
                const selected = session.selectedWords.includes(word);
                return `
                  <button
                    class="${cx('word-tile', selected && 'selected', selected && state.shakeSelection && 'shake')}"
                    data-action="toggle-word"
                    data-word="${escapeHtml(word)}"
                    aria-pressed="${selected ? 'true' : 'false'}"
                    type="button"
                  >
                    <span>${escapeHtml(word)}</span>
                  </button>
                `;
              }).join('')}
            </div>

            <div class="board-controls">
              <button class="btn btn-plain" data-action="shuffle-words" type="button">ערבוב</button>
              <button
                class="btn btn-plain"
                data-action="clear-selection"
                type="button"
                ${selectedCount === 0 ? 'disabled' : ''}
              >נקה בחירה</button>
              <button
                class="btn btn-gold"
                data-action="submit-selection"
                type="button"
                ${selectedCount !== GROUP_SIZE ? 'disabled' : ''}
              >בדוק (${selectedCount}/${GROUP_SIZE})</button>
            </div>`
          : lossPause
            ? renderLossPause(lossPause, state.shakeSelection)
            : renderOutcome(board, session, nextBoard, state.shareNotice, state.canNativeShare ?? supportsNativeShare(), now)}
      </article>
      ${session.status === 'playing' || lossPause ? renderEcosystemCard('outcome') : ''}
    </section>
  `;
}

/** The board as it stood at the last mistake, with one way forward: the solution. */
function renderLossPause(pause: { words: string[]; selected: string[] }, shake: boolean): string {
  return `
    <div class="word-grid is-over" role="group" aria-label="הלוח בסוף המשחק">
      ${pause.words.map((word) => {
        const selected = pause.selected.includes(word);
        return `<div class="${cx('word-tile', selected && 'selected', selected && shake && 'shake')}"><span>${escapeHtml(word)}</span></div>`;
      }).join('')}
    </div>
    <div class="board-controls loss-controls">
      <button class="btn btn-gold" data-action="reveal-solution" type="button">הצגת הפתרון</button>
    </div>`;
}

function renderSolvedBanner(group: WordGroup, revealedOnLoss: boolean, hideTitle = false, animate = false): string {
  return `
    <div class="${cx('solved-row', TIER_CLASS[group.tier], revealedOnLoss && 'was-missed', animate && 'is-new')}">
      <div class="solved-row-head">
        <strong>${hideTitle ? 'מה הכלל? ✦' : escapeHtml(group.title)}</strong>
        <span class="tier-pill">${revealedOnLoss ? 'נחשפה' : escapeHtml(TIER_LABEL[group.tier])}</span>
      </div>
      <p class="solved-words">${escapeHtml(group.words.join(' · '))}</p>
      ${group.note && !hideTitle ? `<p class="solved-note">${escapeHtml(group.note)}</p>` : ''}
    </div>
  `;
}

/** After a weekly: unsolved sister weekly games, the countdown, and the newsletter. */
function renderAfterWeekly(now: Date): string {
  const config = getPublisherConfig();
  const today = getIsraelDateKey(now);
  const weekStart = getWeekStartKey(now);
  const unsolved = config.sisterGames.filter(
    (g) => (!g.startsAt || today >= g.startsAt) && !isSolvedThisWeek(readGameStatus(g.id), weekStart),
  );
  const sisterBlock =
    unsolved.length === 0
      ? ''
      : unsolved.length === 1
        ? `<div class="sister-game">
            <p>יש עוד חידת שבוע שמחכה לכם: <strong>${escapeHtml(unsolved[0]!.title)}</strong>.</p>
            <a class="btn sister-btn" href="${escapeHtml(unsolved[0]!.weeklyUrl)}">לחידת השבוע של ${escapeHtml(unsolved[0]!.title)}</a>
          </div>`
        : `<div class="sister-game">
            <p>עוד חידות שבוע שמחכות לכם:</p>
            <div class="action-row">
              ${unsolved
                .map(
                  (g) =>
                    `<a class="btn sister-btn" href="${escapeHtml(g.weeklyUrl)}">לחידת השבוע של ${escapeHtml(g.title)}</a>`,
                )
                .join('')}
            </div>
          </div>`;
  return `
    <section class="next-weekly-card">
      ${sisterBlock}
      <span class="next-weekly-kicker">החידה הבאה</span>
      <h4>${escapeHtml(formatNextSundayCountdown(now).replace(/\.$/, ''))}</h4>
      <p>רוצים לקבל אותה ישר למייל? הניוזלטר השבועי של ${escapeHtml(config.pressName)} מגיע עם החידה החדשה.</p>
      ${config.newsletterUrl
        ? `<a class="btn btn-gold countdown-signup" href="${escapeHtml(config.newsletterUrl)}" target="_blank" rel="noopener noreferrer">שלחו לי את החידה הבאה</a>`
        : ''}
    </section>`;
}

function renderOutcome(
  board: BoardDefinition,
  session: BoardSession,
  nextBoard: BoardDefinition | null,
  shareNotice: string | null,
  canNativeShare: boolean,
  now: Date,
): string {
  const shareText = buildShareText(board, session);
  const whatsappUrl = buildWhatsAppShareUrl(shareText);
  const won = session.status === 'won';

  return `
    <section class="${cx('outcome-panel', won ? 'won' : 'lost')}">
      <div class="outcome-head">
        <span class="${cx('outcome-badge', won ? 'won' : 'lost')}">
          ${won ? '✓ כל ארבע השכבות פוצחו!' : 'נגמרו הניסיונות. הנה כל ארבע השכבות:'}
        </span>
      </div>

      ${renderRuleBonus(board, session)}
      ${board.editorialNote && (session.ruleBonus || !getRuleBonusGroup(board, session))
        ? `<blockquote class="editorial-note">${escapeHtml(board.editorialNote)}</blockquote>`
        : ''}

      <div class="share-card">
        <p class="share-title">שיתוף תוצאה (בלי ספוילר)</p>
        <pre class="share-preview">${escapeHtml(shareText)}</pre>
        <div class="action-row">
          ${canNativeShare
            ? `<button class="btn btn-primary" data-action="native-share" type="button">שיתוף התוצאה</button>
               <button class="btn btn-plain" data-action="copy-share" type="button">העתקה</button>`
            : `<button class="btn btn-primary" data-action="copy-share" type="button">העתקת תוצאה</button>
               <a class="btn btn-whatsapp" href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer">שיתוף בוואטסאפ</a>`}
        </div>
        ${shareNotice ? `<p class="share-notice" role="status">${escapeHtml(shareNotice)}</p>` : ''}
      </div>

      ${board.isWeekly ? renderAfterWeekly(now) : ''}

      <div class="action-row">
        ${nextBoard
          ? `<button class="btn btn-gold" data-action="start-board" data-board-id="${nextBoard.id}" type="button">לחידה הבאה: ${escapeHtml(nextBoard.title)} ←</button>`
          : ''}
        <button class="btn btn-plain" data-action="start-board" data-board-id="${board.id}" type="button">שחקו שוב</button>
        <button class="btn btn-plain" data-action="nav-library" type="button">לכל החידות</button>
      </div>

      ${renderEcosystemCard('outcome')}
    </section>
  `;
}

/** After a solved board: pick the rule of the last layer from three, for a ✦. */
function renderRuleBonus(board: BoardDefinition, session: BoardSession): string {
  const group = getRuleBonusGroup(board, session);
  if (!group) return '';
  const words = escapeHtml(group.words.join(' · '));
  const title = escapeHtml(group.title);

  if (!session.ruleBonus) {
    return `
      <section class="rule-bonus" aria-label="שאלת בונוס">
        <p class="rule-bonus-kicker">✦ שאלת בונוס</p>
        <p class="rule-bonus-question">מה הכלל שמחבר את השכבה האחרונה?</p>
        <p class="rule-bonus-words">${words}</p>
        <div class="rule-bonus-options">
          ${getRuleBonusOptions(board, group).map((option) => `
            <button class="rule-bonus-option" data-action="rule-bonus-pick" data-choice="${escapeHtml(option)}" type="button">${escapeHtml(option)}</button>
          `).join('')}
        </div>
      </section>`;
  }

  const correct = session.ruleBonus === 'correct';
  return `
    <section class="${cx('rule-bonus', correct ? 'done' : 'missed')}" role="status">
      <p class="rule-bonus-kicker">${correct ? '✦ בול! גם את הכלל פיצחתם' : 'לא הפעם. הכלל של השכבה האחרונה:'}</p>
      <p class="rule-bonus-answer"><strong>${title}</strong></p>
    </section>`;
}

function renderEcosystemCard(placement: 'library' | 'outcome'): string {
  const config = getPublisherConfig();
  const logoSize = placement === 'library' ? 112 : 84;
  const links: string[] = [];

  if (config.publishingUrl) {
    links.push(
      `<a class="ecosystem-cta" href="${escapeHtml(config.publishingUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(config.publishingLabel)}</a>`,
    );
  }
  if (config.magazineUrl) {
    links.push(
      `<a class="ecosystem-cta" href="${escapeHtml(config.magazineUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(config.magazineLabel)}</a>`,
    );
  }
  if (config.newsletterUrl) {
    links.push(
      `<a class="ecosystem-cta" href="${escapeHtml(config.newsletterUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(config.newsletterLabel)}</a>`,
    );
  }

  return `
    <section class="${cx('ecosystem-card', placement)}">
      <div class="ecosystem-logo-col">
        ${getLogoMarkup(logoSize)}
      </div>
      <div class="ecosystem-main-col">
        <div class="ecosystem-copy">
          <span class="ecosystem-eyebrow">${escapeHtml(config.pressName)} · ${escapeHtml(config.tagline)}</span>
          <h3>${escapeHtml(config.ecosystemHeading)}</h3>
          <p>${escapeHtml(config.ecosystemBody)}</p>
        </div>
        ${links.length > 0 ? `<div class="ecosystem-actions">${links.join('')}</div>` : ''}
      </div>
    </section>
  `;
}

/**
 * Help page demo: a one-line "watch" button, so the rules stay right under the title for readers
 * who only want to re-check them. Tapping it shows the video and plays it once (no sound, no loop).
 */
// Bump when demo.mp4 / demo-poster.webp are re-recorded: the server lets browsers cache them for a
// day, so a new version needs a new address or returning visitors keep seeing the old video.
const DEMO_VERSION = '2';

function renderDemoVideo(open: boolean): string {
  const baseUrl = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  if (!open) {
    return `
      <button class="demo-open" data-action="open-demo" type="button">
        <span class="demo-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>
        <span>צפו בהדגמה קצרה</span>
        <span class="demo-length">35 שניות</span>
      </button>`;
  }
  return `
    <figure class="demo-video">
      <video src="${base}demo.mp4?v=${DEMO_VERSION}" poster="${base}demo-poster.webp?v=${DEMO_VERSION}" controls muted playsinline preload="auto" width="390" height="700"
        aria-label="הדגמה קצרה של המשחק, עם כיתוב בכל שלב"></video>
    </figure>`;
}

function renderHelp(state: AppState): string {
  return `
    <section class="help-panel">
      <span class="board-kicker">ב־30 שניות</span>
      <h2>איך משחקים בארבע כפול ארבע</h2>
      ${renderDemoVideo(state.demoOpen === true)}
      <ul class="help-list">
        <li>על הלוח מופיעות <strong>16 מילים</strong> שמתחלקות בדיוק לארבע קבוצות של ארבע מילים.</li>
        <li>בחרו 4 מילים שיש ביניהן מכנה משותף (עולם משמעות, צירוף עברי, שורש, ניקוד, שירה ועוד) ולחצו <strong>בדוק</strong>.</li>
        <li>זהירות ממלכודות: לפעמים מילה אחת נראית שייכת לשתי קבוצות שונות — אבל יש רק חלוקה אחת שלמה לכל הלוח.</li>
        <li>הקבוצות הן <strong>ארבע שכבות</strong>: מהשכבה הבהירה (הקלה) ועד הכהה ביותר (הקשה).</li>
        <li>אם שלוש מהמילים שבחרתם שייכות לאותה שכבה, נגלה לכם שאחת מהן <strong>תועה</strong>.</li>
        <li>מותרות עד <strong>3 טעויות</strong> בלוח. בכל יום ראשון נפתחת חידת שבוע חדשה.</li>
      </ul>
      <div class="action-row" style="margin-top: 22px;">
        <button class="btn btn-gold" data-action="nav-library" type="button">בואו לשחק ←</button>
      </div>
    </section>
  `;
}
