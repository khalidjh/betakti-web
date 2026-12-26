import { error, redirect, type Handle } from '@sveltejs/kit';
import { adminAuth } from '$lib/firebase/admin';
import { isLocale, type Locale } from '$lib/i18n';
import { addLocalePrefix, isAppPath, localeFromPath, stripLocalePrefix } from '$lib/locale-path';
import { getAppHref } from '$lib/seo/config';
import { setLocale } from '$lib/paraglide/runtime.js';

async function loadUser(cookie: string | undefined): Promise<App.Locals['user']> {
  if (!cookie) return null;
  try {
    const decoded = await adminAuth().verifySessionCookie(cookie, true);
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      subscription: (decoded.subscription as 'free' | 'pro' | undefined) ?? null,
      isAdmin: decoded.admin === true
    };
  } catch {
    return null;
  }
}

function negotiateLocale(event: Parameters<Handle>[0]['event']): Locale {
  const path = event.url.pathname;

  // 1. URL prefix is the source of truth for SEO: `/en/*` is always English.
  if (localeFromPath(path) === 'en') return 'en';

  // 2. Marketing pages are deterministic per URL — the un-prefixed path is
  //    always the Arabic (base) canonical, regardless of any saved preference.
  //    This keeps one language per URL so both can be indexed independently.
  if (!isAppPath(path)) return 'ar';

  // 3. In-app pages honour the user's saved/negotiated preference.
  const paraglide = event.cookies.get('PARAGLIDE_LOCALE');
  if (isLocale(paraglide)) return paraglide;
  const cookieLocale = event.cookies.get('locale');
  if (isLocale(cookieLocale)) return cookieLocale;

  const header = event.request.headers.get('accept-language');
  if (header) {
    const parts = header.split(',').map((p) => p.split(';')[0]!.trim().toLowerCase());
    for (const part of parts) {
      if (part.startsWith('ar')) return 'ar';
      if (part.startsWith('en')) return 'en';
    }
  }
  return 'ar';
}

/**
 * The web editor and web accounts aren't ready (Khalid, 2026-10-09), so these
 * pages send people to the app instead — bookmarks, old shares and search
 * results included. Temporary (302) so they can come back. `/auth/login`,
 * `/admin` and `/api` stay: the admin tools sign in through them.
 */
const WEB_APP_PATHS = [
  '/home',
  '/projects',
  '/editor',
  '/settings',
  '/subscription',
  '/tools',
  '/auth/register'
];

export const handle: Handle = async ({ event, resolve }) => {
  const bare = stripLocalePrefix(event.url.pathname);
  const webApp = WEB_APP_PATHS.find((p) => bare === p || bare.startsWith(p + '/'));
  if (webApp) redirect(302, getAppHref(`redirect_${webApp.slice(1).replace('/', '_')}`));

  event.locals.user = await loadUser(event.cookies.get('__session'));
  event.locals.locale = negotiateLocale(event);

  // admin/+layout.server.ts guards the pages, but SvelteKit runs form actions
  // before any layout, never runs layouts for endpoints, and lets a request for
  // a page's data say which layouts to skip.
  if (
    event.route.id?.startsWith('/admin') &&
    (event.request.method !== 'GET' || event.isDataRequest) &&
    !event.locals.user?.isAdmin
  ) {
    error(404, 'Not found');
  }

  // `/` is a page again. It used to redirect into the guest editor, which
  // meant the most-linked URL on the domain — the one people search for by
  // brand and the one every share points at — was not indexable, and the
  // landing content sat at `/welcome` where nothing linked to it. The editor
  // is one tap away from here instead.
  // Only persist the language cookie from in-app pages, where it stores the
  // user's preference. Marketing pages are locale-by-URL, so writing the cookie
  // there would clobber an app user's choice when they visit a public page.
  if (
    isAppPath(event.url.pathname) &&
    event.cookies.get('PARAGLIDE_LOCALE') !== event.locals.locale
  ) {
    event.cookies.set('PARAGLIDE_LOCALE', event.locals.locale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax'
    });
  }
  setLocale(event.locals.locale, { reload: false });

  // Safari's "get the app" bar would sit on top of somebody's invitation.
  const isInvitation = event.route.id?.startsWith('/d/') ?? false;

  return resolve(event, {
    transformPageChunk: ({ html }) =>
      (isInvitation ? html.replace(/<meta name="apple-itunes-app"[^>]*>/, '') : html)
        .replace('%lang%', event.locals.locale)
        .replace('%dir%', event.locals.locale === 'ar' ? 'rtl' : 'ltr')
  });
};
