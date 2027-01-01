/**
 * Cloudflare Worker entry point for the static site.
 *
 * Workers Static Assets' `_redirects` file only supports proxy (200)
 * redirects to *relative* paths — unlike classic Cloudflare Pages, it
 * rejects any rule pointing at an external origin ("Proxy (200) redirects
 * can only point to relative paths"). Since netlify/functions/*.js stays on
 * Netlify (see CLAUDE.md's "Hosting split" section), the app still needs
 * same-origin /.netlify/functions/* and /api/v1/* paths to resolve
 * somewhere — this script does that proxying itself, in real code, instead
 * of a declarative redirects file.
 *
 * Everything else falls through to env.ASSETS.fetch(), which serves the
 * built dist/ files (SPA fallback handled by wrangler.toml's
 * `not_found_handling`).
 */

const NETLIFY_ORIGIN = 'https://presora-app.netlify.app';
const SUPABASE_AUTH_CALLBACK = 'https://wxwdymchrmhxeiccznzg.supabase.co/auth/v1/callback';

// Known crawlers that must be able to read public marketing pages even when
// Cloudflare's edge bot management would otherwise challenge them. This is a
// defence-in-depth fallback for the dashboard settings (Bot Fight Mode /
// Turnstile scoped to /api/* and /dashboard/*) — the Worker itself never
// blocks, but it stamps the right headers so a crawler that does get through
// sees an indexable, cacheable response instead of an opaque challenge page.
const CRAWLER_UA = /GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-Web|Claude-SearchBot|anthropic-ai|PerplexityBot|Google-Extended|Googlebot|Bingbot|Slackbot|LinkedInBot|Twitterbot|facebookexternalhit|WhatsApp|TelegramBot|Discordbot/i;

function isCrawler(request) {
  const ua = request.headers.get('User-Agent') || '';
  return CRAWLER_UA.test(ua);
}

function proxy(request, targetUrl) {
  const upstream = new URL(targetUrl);
  return fetch(new Request(upstream, request));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Anonymous landing-page section tracking → Workers Analytics Engine.
    if (url.pathname === '/api/track' && request.method === 'POST') {
      try {
        const { section, path } = JSON.parse((await request.text()).slice(0, 512));
        if (typeof section === 'string' && env.SECTION_VIEWS) {
          env.SECTION_VIEWS.writeDataPoint({
            blobs: [section.slice(0, 64), String(path || '/').slice(0, 128)],
            doubles: [1],
            indexes: [section.slice(0, 64)],
          });
        }
      } catch {
        // malformed beacons are ignored
      }
      return new Response(null, { status: 204 });
    }

    // Google OAuth proxy — hides the Supabase project ID.
    if (url.pathname === '/auth/callback') {
      const target = new URL(SUPABASE_AUTH_CALLBACK);
      target.search = url.search;
      return proxy(request, target);
    }

    // Netlify Functions — reverse-proxied so the browser still sees a
    // same-origin /.netlify/functions/* path.
    if (url.pathname.startsWith('/.netlify/functions/')) {
      return proxy(request, NETLIFY_ORIGIN + url.pathname + url.search);
    }

    // Public API (ApiDocs.tsx) — same proxy target, its own clean path.
    if (url.pathname === '/api/v1/analyze') {
      return proxy(request, NETLIFY_ORIGIN + '/.netlify/functions/api-analyze' + url.search);
    }
    if (url.pathname === '/api/v1/analyses') {
      return proxy(request, NETLIFY_ORIGIN + '/.netlify/functions/api-analyses' + url.search);
    }

    // www → apex redirect. Netlify's own "primary domain" setting used to
    // do this; that config lived on Netlify's side, not in this repo, and
    // stopped applying once the DNS records moved to Cloudflare Custom
    // Domains, so it has to be replicated here now that both hostnames
    // point at this Worker independently.
    //
    // presora.app is the primary domain; www stays alive for links in emails
    // and Google. wrangler.toml's `run_worker_first` sends pages here before
    // the static assets, otherwise www pages would never be redirected.
    //
    // This must stay below the API routes: a page still open on www would
    // have its same-origin requests blocked by the CSP (connect-src 'self')
    // if they were redirected to the apex.
    if (url.hostname === 'www.presora.app') {
      url.hostname = 'presora.app';
      return Response.redirect(url.toString(), 301);
    }

    const response = await env.ASSETS.fetch(request);

    // Vite emits content-hashed filenames under /assets/, so they can be
    // cached forever. Everything else keeps the default revalidation.
    const isHashedAsset = url.pathname.startsWith('/assets/') && response.ok;
    // Defaults only: public/_headers sets stricter values on static files.
    const withSecurityHeaders = (res) => {
      const headers = new Headers(res.headers);
      const setDefault = (name, value) => {
        if (!headers.has(name)) headers.set(name, value);
      };
      setDefault('X-Content-Type-Options', 'nosniff');
      setDefault('X-Frame-Options', 'SAMEORIGIN');
      setDefault('Referrer-Policy', 'strict-origin-when-cross-origin');
      setDefault('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      if (isHashedAsset) {
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      }
      return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers,
      });
    };

    // Stamp crawler-friendly headers on public (non-API, non-dashboard) pages
    // so search/citation bots and link-preview crawlers get an explicit
    // indexable, cacheable signal. API/dashboard paths are left untouched.
    const isPublicPage =
      !url.pathname.startsWith('/.netlify/') &&
      !url.pathname.startsWith('/api/') &&
      !url.pathname.startsWith('/dashboard') &&
      !url.pathname.startsWith('/settings') &&
      !url.pathname.startsWith('/reports') &&
      !url.pathname.startsWith('/profile') &&
      !url.pathname.startsWith('/automations');

    if (isPublicPage && isCrawler(request)) {
      const headers = new Headers(response.headers);
      headers.set('X-Robots-Tag', 'index, follow');
      headers.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
      return withSecurityHeaders(new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      }));
    }

    return withSecurityHeaders(response);
  },
};
