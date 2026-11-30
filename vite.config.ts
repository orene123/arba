import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { HtmlTagDescriptor, Plugin, UserConfig } from 'vite';

const localCacheRoot = process.env.LOCALAPPDATA ?? process.env.TEMP ?? '.';

const OG_IMAGE_FILE = 'og-image.png';
const OG_IMAGE_ALT = 'ארבע כפול ארבע — משחק קשרים עברי של ביטאון שירה';

function socialMetaPlugin(publicUrl: string): Plugin {
  const base = publicUrl ? (publicUrl.endsWith('/') ? publicUrl : `${publicUrl}/`) : '';
  const imageUrl = base ? new URL(OG_IMAGE_FILE, base).toString() : `/${OG_IMAGE_FILE}`;

  return {
    name: 'social-meta',
    configResolved(config) {
      if (config.command === 'build' && !base) {
        config.logger.warn(
          '\n[social-meta] VITE_GAME_PUBLIC_URL is not set: share previews will use a relative og:image.\n',
        );
      }
    },
    transformIndexHtml(): HtmlTagDescriptor[] {
      const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({ tag: 'meta', attrs, injectTo: 'head' });
      const tags = [
        meta({ property: 'og:image', content: imageUrl }),
        meta({ property: 'og:image:width', content: '1200' }),
        meta({ property: 'og:image:height', content: '630' }),
        meta({ property: 'og:image:alt', content: OG_IMAGE_ALT }),
        meta({ name: 'twitter:card', content: 'summary_large_image' }),
        meta({ name: 'twitter:image', content: imageUrl }),
      ];
      if (base) {
        tags.unshift(meta({ property: 'og:url', content: base }));
      }
      return tags;
    },
  };
}

function readEnvValue(key: string, mode: string): string {
  if (process.env[key]) return process.env[key]!.trim();
  for (const file of [`.env.${mode}.local`, `.env.${mode}`, '.env.local', '.env']) {
    const full = path.resolve(file);
    if (!existsSync(full)) continue;
    for (const line of readFileSync(full, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (match && match[1] === key && match[2]) {
        return match[2].replace(/^(['"])(.*)\1$/, '$2').trim();
      }
    }
  }
  return '';
}

/** Keeps the draft test build out of search engines. */
function noIndexPlugin(): Plugin {
  return {
    name: 'no-index',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, injectTo: 'head' }],
  };
}

/** Adds Cloudflare Web Analytics to production builds only (not dev or draft test builds). */
function cloudflareAnalyticsPlugin(token: string): Plugin {
  const snippet = `    <!-- Cloudflare Web Analytics --><script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${token}"}'></script><!-- End Cloudflare Web Analytics -->`;
  return {
    name: 'cloudflare-analytics',
    transformIndexHtml: (html: string) => html.replace('</body>', `${snippet}\n  </body>`),
  };
}

function basePathFrom(publicUrl: string): string {
  if (!publicUrl) return '/';
  const pathname = new URL(publicUrl).pathname;
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

export default ({ command, mode, isPreview }: { command: string; mode: string; isPreview?: boolean }): UserConfig => {
  const publicUrl = readEnvValue('VITE_GAME_PUBLIC_URL', mode);
  const cfBeaconToken = readEnvValue('VITE_CF_BEACON_TOKEN', mode);

  return {
    base: command === 'build' || isPreview ? basePathFrom(publicUrl) : '/',
    plugins: [
      socialMetaPlugin(publicUrl),
      ...(mode === 'drafts' ? [noIndexPlugin()] : []),
      ...(command === 'build' && mode === 'production' && cfBeaconToken ? [cloudflareAnalyticsPlugin(cfBeaconToken)] : []),
    ],
    // The draft test build (`--mode drafts`) includes unpublished drafts; every
    // other build compiles this to false so the drafts are dropped entirely.
    define: { __DRAFT_PREVIEW__: JSON.stringify(mode === 'drafts') },
    cacheDir: path.join(localCacheRoot, 'arba', 'vite-cache'),
    server: {
      port: 5178,
      strictPort: true,
    },
    preview: {
      port: 5178,
      strictPort: true,
    },
    optimizeDeps: {
      noDiscovery: true,
    },
  };
};
