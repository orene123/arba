/**
 * Publisher & Ecosystem Configuration — ביטאון שירה
 */

export interface PublisherConfig {
  pressName: string;
  tagline: string;
  weeklyEyebrow: string;
  ecosystemHeading: string;
  ecosystemBody: string;
  hubUrl: string;
  magazineLabel: string;
  magazineUrl: string;
  newsletterLabel: string;
  newsletterUrl: string;
  publishingLabel: string;
  publishingUrl: string;
  gamePublicUrl: string;
}

function readEnv(key: string): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  const value = metaEnv?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

export function getPublisherConfig(): PublisherConfig {
  const pressName = readEnv('VITE_PRESS_NAME') || 'ביטאון שירה';
  const magazineUrl = readEnv('VITE_MAGAZINE_URL') || 'https://magazine.poetry.co.il/';
  const newsletterUrl =
    readEnv('VITE_NEWSLETTER_URL') ||
    'https://poetry.us12.list-manage.com/subscribe?u=8c7aae8ded639271559c18744&id=e91b72610b';
  const publishingUrl = readEnv('VITE_PUBLISHING_URL') || 'https://poetry.co.il/about/bitaon-shira-publishing/';
  const hubUrl = readEnv('VITE_HUB_URL') || 'https://games.poetry.co.il/';
  const gamePublicUrl = readEnv('VITE_GAME_PUBLIC_URL');

  return {
    pressName,
    tagline: 'הוצאה לאור לשירה',
    weeklyEyebrow: `חידת השבוע · ${pressName}`,
    ecosystemHeading: 'כותבים שירה?',
    ecosystemBody:
      'ביטאון שירה היא הוצאה לאור לשירה עברית המלווה משוררות ומשוררים בדרך לספר שלם — ולצידה כתב העת השבועי והניוזלטר שלנו.',
    hubUrl,
    magazineLabel: 'לכתב העת השבועי',
    magazineUrl,
    newsletterLabel: 'לניוזלטר השבועי',
    newsletterUrl,
    publishingLabel: 'להוצאה לאור',
    publishingUrl,
    gamePublicUrl,
  };
}

export function resolveShareUrl(config: PublisherConfig = getPublisherConfig(), isWeekly = false): string {
  const base = config.gamePublicUrl || resolveBrowserUrl();
  if (!base) return '';
  if (!isWeekly) return base;
  try {
    const parsed = new URL(base);
    parsed.searchParams.set('mode', 'weekly');
    return parsed.toString();
  } catch {
    return base;
  }
}

function resolveBrowserUrl(): string {
  try {
    if (typeof window === 'undefined' || !window.location?.href) return '';
    const parsed = new URL(window.location.href);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return '';
    }
    parsed.search = '';
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return '';
  }
}
