import { getPublisherConfig, resolveShareUrl } from './config/publisher.ts';
import { MAX_MISTAKES, type BoardDefinition, type BoardSession, type GroupTier } from './types.ts';

/** Each guess is shared as four Hebrew letters: the layer (א lightest, ד deepest) of each word. */
const TIER_LETTER: Record<GroupTier, string> = {
  1: 'א',
  2: 'ב',
  3: 'ג',
  4: 'ד',
};

export function buildShareText(board: BoardDefinition, session: BoardSession): string {
  const config = getPublisherConfig();
  const titleLine = board.isWeekly
    ? `ארבע כפול ארבע · ${board.publishDateLabel ?? 'חידת השבוע'}: "${board.title}"`
    : `ארבע כפול ארבע · חידה ${board.order}: "${board.title}"`;

  const gridLines = session.guesses.map((guess) =>
    guess.tiers.map((tier) => TIER_LETTER[tier]).join(' '),
  );

  const mistakesUsed = MAX_MISTAKES - session.mistakesLeft;
  const summaryLine = session.status === 'won'
    ? mistakesUsed === 0
      ? 'פיצחתי בלי אף טעות!'
      : mistakesUsed === 1
        ? 'פיצחתי עם טעות אחת.'
        : `פיצחתי עם ${mistakesUsed} טעויות.`
    : `פיצחתי ${session.solvedGroupIds.length} מתוך 4 שכבות.`;

  const lines = [titleLine, ...gridLines, summaryLine];
  if (session.status === 'won' && session.ruleBonus === 'correct') {
    lines.push('✦ וניחשתי גם את הכלל של השכבה האחרונה');
  }
  const url = resolveShareUrl(config, Boolean(board.isWeekly));
  if (url) {
    lines.push(url);
  } else {
    lines.push(`מבית ${config.pressName}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function supportsNativeShare(): boolean {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
    // Prefer the OS share sheet on touch devices; desktop keeps direct WhatsApp + copy.
    return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  } catch {
    return false;
  }
}

export type NativeShareResult = 'shared' | 'cancelled' | 'failed';

export async function nativeShareText(text: string): Promise<NativeShareResult> {
  try {
    if (!supportsNativeShare()) return 'failed';
    await navigator.share({ text });
    return 'shared';
  } catch (error) {
    // Closing the share sheet is a choice, not a failure: don't copy behind it.
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

export async function copyShareText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand.
  }
  return fallbackCopy(text);
}

function fallbackCopy(text: string): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  }
  document.body.removeChild(textarea);
  return success;
}
