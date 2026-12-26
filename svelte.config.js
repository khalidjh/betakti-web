import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter(),
    alias: {
      $lib: 'src/lib'
    },
    // The server always believes it is ORIGIN (betakti.com), so a reply sent from
    // the invitations' own address would otherwise be refused as cross-site.
    csrf: { trustedOrigins: ['https://d.betakti.com'] },
    prerender: {
      // `*` keeps crawling the Arabic (root) marketing pages. The /en entries
      // force the English variants of the prerendered marketing pages to be
      // generated too, since the prerender crawler won't otherwise discover
      // them (they live behind the /en reroute). `/` and `/en` are absent on
      // purpose — they redirect to the guest editor and have no page to render.
      entries: ['*', '/en', '/en/pricing', '/en/privacy', '/en/terms', '/en/dmca'],
      handleHttpError: 'warn'
    }
  }
};

export default config;
