// Surface Metro Retro relay: one Cloudflare Worker (free plan) that does three jobs for an old device.
//
//   1. Serves the board page. Windows RT 8.1's Internet Explorer 11 can't agree a TLS cipher with many modern
//      hosts (it lacks ECDHE-RSA with AES-GCM), but it does connect to Cloudflare. GET / and the board's files
//      are fetched from BOARD_ORIGIN (by default the public GitHub Pages copy of this repo: code only, no data).
//   2. Proxies the weather: GET /weather?... goes to api.open-meteo.com, same reason.
//   3. Holds your feed privately: your agent PUTs feed JSON to /feed with WRITE_TOKEN; the board GETs it with
//      the device token. The feed lives in Workers KV, never in any repo.
//
// Setup: relay/README.md. Bindings: KV namespace FEED. Secrets: DEVICE_TOKENS (comma-separated SHA-256 hex
// hashes of device tokens), WRITE_TOKEN_HASH (SHA-256 hex of your write token). Variable: BOARD_ORIGIN.
// It stores only the latest feed, logs nothing itself, and forwards no cookies.

const DEFAULT_ORIGIN = 'https://tayloroneal.github.io/surface-metro-retro';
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
    const r = await fetch(origin + path, { headers: { 'user-agent': 'surface-metro-retro-relay' } });
    const out = new Headers(r.headers);
    out.delete('set-cookie');
    out.set('cache-control', 'public, max-age=300');
    return new Response(r.body, { status: r.status, headers: out });
  },
};
