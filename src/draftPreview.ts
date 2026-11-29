/**
 * Draft test build ("npm run package:test").
 *
 * The test build is the normal game plus the unpublished drafts, served from
 * its own hidden folder. It adds a date switcher so each draft can be played
 * as players will see it on its Sunday, and keeps its progress apart from the
 * real game. Regular builds compile this flag to `false`, so the drafts and
 * this code are dropped from them entirely.
 */
declare const __DRAFT_PREVIEW__: boolean | undefined;

export const IS_DRAFT_PREVIEW: boolean = typeof __DRAFT_PREVIEW__ !== 'undefined' && __DRAFT_PREVIEW__ === true;

const DATE_PARAM = 'date';
const DATE_STORE = 'test-build.date';

function isDateKey(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)));
}

/** The pretend date chosen in the test build (YYYY-MM-DD), or null for "today". */
export function getPreviewDateKey(): string | null {
  if (!IS_DRAFT_PREVIEW || typeof window === 'undefined') return null;
  try {
    const fromUrl = new URLSearchParams(window.location.search).get(DATE_PARAM);
    if (isDateKey(fromUrl)) {
      window.sessionStorage.setItem(DATE_STORE, fromUrl);
      return fromUrl;
    }
    const stored = window.sessionStorage.getItem(DATE_STORE);
    return isDateKey(stored) ? stored : null;
  } catch {
    return null;
  }
}

/** "Now" for the game: the real time, or noon (Israel) on the chosen test date. */
export function currentTime(): Date {
  const key = getPreviewDateKey();
  return key ? new Date(`${key}T10:00:00Z`) : new Date();
}

/** Storage keys are prefixed in the test build so testing never touches real progress. */
export function storageKey(key: string): string {
  return IS_DRAFT_PREVIEW ? `test-build.${key}` : key;
}
