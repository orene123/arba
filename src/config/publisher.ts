import { IS_DRAFT_PREVIEW } from '../draftPreview.ts';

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
  /** The other weekly game, offered after this one's weekly is done. */
  sisterGame: { id: string; title: string; weeklyUrl: string };
  /** All other weekly games in the suite (optional `startsAt` gates unreleased weeklies). */
  sisterGames: ReadonlyArray<{ id: string; title: string; weeklyUrl: string; startsAt?: string }>;
}

/**
 * Tags links that leave the games with UTM parameters, so the press can see in
 * its site analytics which game sent each visitor. (Mailchimp's hosted signup
 * form ignores them unless the form has matching hidden fields.)
 */
export function withUtm(url: string, campaign: string, content: string): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('utm_source', 'games.poetry.co.il');
    parsed.searchParams.set('utm_medium', 'game');
    parsed.searchParams.set('utm_campaign', campaign);
    parsed.searchParams.set('utm_content', content);
    return parsed.toString();
  } catch {
    return url;
  }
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
    magazineUrl: withUtm(magazineUrl, 'arba', 'magazine'),
    newsletterLabel: 'לניוזלטר השבועי',
    newsletterUrl: withUtm(newsletterUrl, 'arba', 'newsletter'),
    publishingLabel: 'להוצאה לאור',
    publishingUrl: withUtm(publishingUrl, 'arba', 'publishing'),
    gamePublicUrl,
    sisterGame: {
      id: 'find-the-rule',
      title: 'מצא את הכלל',
      weeklyUrl: IS_DRAFT_PREVIEW ? '/find-the-rule-test/?mode=weekly' : '/find-the-rule/?mode=weekly',
    },
    sisterGames: [
      {
        id: 'find-the-rule',
        title: 'מצא את הכלל',
        weeklyUrl: IS_DRAFT_PREVIEW ? '/find-the-rule-test/?mode=weekly' : '/find-the-rule/?mode=weekly',
      },
      {
        id: 'target-word',
        title: 'מילת מטרה',
        weeklyUrl: IS_DRAFT_PREVIEW ? '/target-word-test/?mode=weekly' : '/target-word/?mode=weekly',
        startsAt: '2026-12-13',
      },
    ],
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
