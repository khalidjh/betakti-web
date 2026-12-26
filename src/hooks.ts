import type { Reroute } from '@sveltejs/kit';
import { stripLocalePrefix } from '$lib/locale-path';

/** Where invitations live; see deploy/nginx/d.betakti.com.conf. */
const INVITATIONS_HOST = 'd.betakti.com';

/**
 * Map `/en/*` URLs onto the underlying (Arabic-base) routes so a single set of
 * route files serves both languages. The locale itself is resolved from the
 * original `event.url.pathname` in `hooks.server.ts` (which is untouched by
 * rerouting). Runs on both server and client.
 *
 * On `d.betakti.com` the invitation is at the root. nginx has already put the
 * `/d` back by the time the server sees it, so that half is for the browser.
 */
export const reroute: Reroute = ({ url }) => {
  if (url.hostname === INVITATIONS_HOST && !url.pathname.startsWith('/d/')) {
    return '/d' + url.pathname;
  }
  if (url.pathname === '/en' || url.pathname.startsWith('/en/')) {
    return stripLocalePrefix(url.pathname);
  }
};
