// Surface Metro Retro relay: one Cloudflare Worker (free plan) that does three jobs for an old device.
//
//   1. Serves the board page. Windows RT 8.1's Internet Explorer 11 can't agree a TLS cipher with many modern
//      hosts (it lacks ECDHE-RSA with AES-GCM), but it does connect to Cloudflare. GET / and the board's files
//      are fetched from BOARD_ORIGIN (by default this public repo's web/ folder: code only, no data).
//   2. Proxies the weather: GET /weather?... goes to api.open-meteo.com, same reason.
//   3. Holds your feed privately: your agent PUTs feed JSON to /feed with WRITE_TOKEN; the board GETs it with
//      the device token. The feed lives in Workers KV, never in any repo.
//
// Setup: relay/README.md. Bindings: KV namespace FEED. Secrets: DEVICE_TOKENS (comma-separated SHA-256 hex
// hashes of device tokens), WRITE_TOKEN_HASH (SHA-256 hex of your write token). Variable: BOARD_ORIGIN.
// It stores only the latest feed, logs nothing itself, and forwards no cookies.

// The board's files straight from this public repo (code and an invented sample feed only). No GitHub Pages
// needed: the Worker sets the file types itself, because raw.githubusercontent.com serves everything as text.
const DEFAULT_ORIGIN = 'https://raw.githubusercontent.com/TaylorONeal/surface-metro-retro/main/web';
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'application/javascript; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png', svg: 'image/svg+xml', ico: 'image/x-icon', txt: 'text/plain; charset=utf-8' };
// The repo holds examples; a built copy has the real names. Fall back so both kinds of origin work.
const FALLBACK = { '/config.js': '/config.example.js', '/feed.js': '/feed.example.js' };
const MAX_FEED_BYTES = 256 * 1024;

async function sha256hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function bearer(req) {
  const h = req.headers.get('authorization') || '';
  return h.startsWith('Bearer ') ? h.slice(7).trim() : '';
}

// Constant-time-ish compare of two hex strings of equal length.
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function tokenIn(token, hashList) {
  if (!token || !hashList) return false;
  const h = await sha256hex(token);
  return hashList.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).some((x) => same(x, h));
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' },
});

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.pathname === '/feed') {
      if (req.method === 'GET') {
        if (!(await tokenIn(bearer(req), env.DEVICE_TOKENS))) return json({ error: 'device not paired' }, 401);
        const feed = await env.FEED.get('feed');
        return feed ? new Response(feed, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' } }) : json({ updated: null });
      }
      if (req.method === 'PUT') {
        if (!(await tokenIn(bearer(req), env.WRITE_TOKEN_HASH))) return json({ error: 'bad write token' }, 401);
        const text = await req.text();
        if (text.length > MAX_FEED_BYTES) return json({ error: 'feed too large' }, 413);
        try { JSON.parse(text); } catch { return json({ error: 'not JSON' }, 400); }
        await env.FEED.put('feed', text);
        return json({ ok: true, bytes: text.length });
      }
      return json({ error: 'method not allowed' }, 405);
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });

    if (url.pathname === '/weather') {
      const r = await fetch('https://api.open-meteo.com/v1/forecast' + url.search, { headers: { 'user-agent': 'surface-metro-retro-relay' } });
      return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600' } });
    }

    // Everything else: the board's static files from the public origin. No cookies or auth headers go upstream.
    const origin = (env.BOARD_ORIGIN || DEFAULT_ORIGIN).replace(/\/$/, '');
    const path = url.pathname === '/' ? '/index.html' : url.pathname;
    if (path.includes('..')) return new Response(null, { status: 400 });
    const ext = (path.match(/\.([a-z0-9]+)$/i) || [])[1];
    if (!ext || !TYPES[ext.toLowerCase()]) return new Response('Not found', { status: 404 });
    const get = (p) => fetch(origin + p, { headers: { 'user-agent': 'surface-metro-retro-relay' } });
    let r = await get(path);
    if (r.status === 404 && FALLBACK[path]) r = await get(FALLBACK[path]);
    // settings.js only exists on a stick install; an empty script keeps IE quiet.
    if (r.status === 404 && path === '/settings.js') return new Response('', { headers: { 'content-type': TYPES.js, 'cache-control': 'public, max-age=300' } });
    // Fresh headers: upstream's (cookies, text/plain, sandboxing CSP) never reach the device.
    const out = new Headers({ 'content-type': TYPES[ext.toLowerCase()], 'cache-control': 'public, max-age=300' });
    return new Response(r.ok ? r.body : 'Not found', { status: r.ok ? 200 : r.status, headers: out });
  },
};
