// Surface Metro Retro relay: one Cloudflare Worker (free plan) that does three jobs for an old device.
//
//   1. Serves the board page. Windows RT 8.1's Internet Explorer 11 can't agree a TLS cipher with many modern
//      hosts (it lacks ECDHE-RSA with AES-GCM), but it does connect to Cloudflare. GET / and the board's files
//      are fetched from BOARD_ORIGIN (by default the public GitHub Pages copy of this repo: code only, no data).
//   2. Proxies the weather: GET /weather?... goes to api.open-meteo.com, same reason.
//   3. Holds your feed privately: your agent PUTs feed JSON to /feed with WRITE_TOKEN; the board GETs it with
//      the device token. The feed lives in Workers KV, never in any repo.
//
//   4. Start screen live tiles (Windows 8.1): /pin/<tile key>/ lists tiles you can pin; each pin page points
//      Windows' tile poller at /tile/<tile key>/<name>/<1-5>, which turns a few feed lines into tile XML. The
//      poller can't send headers, so the tile key rides in the path and unlocks only that short tile text.
//
// Setup: relay/README.md. Bindings: KV namespace FEED. Secrets: DEVICE_TOKENS (comma-separated SHA-256 hex
// hashes of device tokens), WRITE_TOKEN_HASH (SHA-256 hex of your write token), TILE_KEYS (optional,
// comma-separated hashes of tile keys). Variable: BOARD_ORIGIN.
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

/* ---------- Start screen live tiles ---------- */

// What each pinnable tile cycles through. "now" is the one to pin first: it rotates through the day's essentials.
// Personal sections (people, signature) are never sent to the Start screen.
const TILES = {
  now: { label: 'now', color: '#0050ef', faces: [['focus', 0], ['next', 0], ['surfacing', 0], ['blockers', 0], ['narratives', 0]] },
  focus: { label: 'today\u2019s one thing', color: '#fa6800', faces: [['focus', 0]] },
  next: { label: 'next up', color: '#d80073', faces: [['next', 0], ['next', 1], ['next', 2]] },
  surfacing: { label: 'surfacing', color: '#00aba9', faces: [['surfacing', 0], ['surfacing', 1], ['surfacing', 2], ['surfacing', 3], ['surfacing', 4]] },
  blockers: { label: 'blockers', color: '#a20025', faces: [['blockers', 0], ['blockers', 1], ['blockers', 2]] },
  stories: { label: 'the story so far', color: '#76608a', faces: [['narratives', 0], ['narratives', 1], ['narratives', 2], ['narratives', 3]] },
};

const xml = (s) => String(s == null ? '' : s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);
const html = xml;

function until(iso, now) {
  const t = Date.parse(iso);
  if (isNaN(t)) return '';
  const m = Math.round((t - now) / 60000);
  if (m <= 0) return 'now';
  if (m < 60) return 'in ' + m + ' min';
  if (m < 1440) return 'in ' + Math.round(m / 60) + ' h';
  return Math.round(m / 1440) === 1 ? 'tomorrow' : 'in ' + Math.round(m / 1440) + ' days';
}

// One face of a tile as [header, body], or null when the feed has nothing for it.
export function tileFace(feed, section, i, now = Date.now()) {
  const s = feed && feed[section];
  if (section === 'focus') return s && s.title ? ['today\u2019s one thing', s.title + (s.next ? ' \u00b7 next: ' + s.next : '')] : null;
  if (!Array.isArray(s)) return null;
  if (section === 'next') {
    const upcoming = s.filter((e) => e && e.title && !(Date.parse(e.when) < now - 15 * 60000));
    const e = upcoming[i];
    return e ? [until(e.when, now) || 'next up', e.title + (e.prep ? ' \u00b7 prep: ' + e.prep : '')] : null;
  }
  const it = s[i];
  if (!it || !it.title) return null;
  if (section === 'surfacing') return [it.kind || 'surfacing', it.title];
  if (section === 'blockers') {
    const d = Math.floor((now - Date.parse(it.since)) / 86400000);
    return ['stuck' + (d >= 0 ? ' ' + d + (d === 1 ? ' day' : ' days') : ''), it.title + (it.unblock ? ' \u00b7 ' + it.unblock : '')];
  }
  if (section === 'narratives') return [it.chapter || 'the story so far', it.title + (it.next ? ' \u00b7 next: ' + it.next : '')];
  return null;
}

export function tileXml(face) {
  const [head, body] = face || ['', 'nothing here right now'];
  return '<tile><visual version="2">' +
    '<binding template="TileSquare150x150Text02" fallback="TileSquareText02"><text id="1">' + xml(head) + '</text><text id="2">' + xml(body) + '</text></binding>' +
    '<binding template="TileWide310x150Text09" fallback="TileWideText09"><text id="1">' + xml(head) + '</text><text id="2">' + xml(body) + '</text></binding>' +
    '</visual></tile>';
}

const PAGE_CSS = 'body{margin:0;font-family:"Segoe UI",Arial,sans-serif;background:#1d1d1d;color:#fff;padding:4vh 6vh}' +
  'h1{font-weight:200;font-size:7vh;margin:0 0 3vh}p,li{font-size:2.6vh;line-height:1.45;max-width:60em}' +
  'a.t{display:inline-block;width:30vh;height:14vh;margin:0 1.5vh 1.5vh 0;padding:2vh;box-sizing:border-box;color:#fff;text-decoration:none;font-size:3vh;font-weight:300;vertical-align:top}' +
  'a.back{display:inline-block;margin-top:3vh;padding:1.6vh 3vh;background:#fff;color:#1d1d1d;text-decoration:none;font-size:2.8vh}';

function listPage(origin, key) {
  let tiles = '';
  for (const [name, t] of Object.entries(TILES)) tiles += '<a class="t" style="background:' + t.color + '" href="' + html(origin + '/pin/' + key + '/' + name) + '">' + html(t.label) + '</a>';
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="X-UA-Compatible" content="IE=edge"><title>start tiles</title><style>' + PAGE_CSS + '</style></head><body>' +
    '<h1>start tiles</h1>' +
    '<p>Pin <b>now</b> first: it rotates through your one thing, what\u2019s next, what surfaced, what\u2019s stuck and your main story. Add the others only if you want them.</p>' +
    tiles +
    '<p>How to pin (Windows 8.1 only lets you pin one tile at a time, by hand):</p><ol>' +
    '<li>Open this page in the <b>touch</b> Internet Explorer (the Start screen tile), not the full-screen board. The board\u2019s kiosk window has no pin button.</li>' +
    '<li>Tap a tile above. On its page, tap the <b>star</b> (favorites) at the bottom, then the <b>pin</b> icon, then <b>Pin to Start</b>.</li>' +
    '<li>Tap <b>back to tile list</b> on that page to pin the next one. No need to close or reopen Internet Explorer.</li>' +
    '<li>On Start, press and hold the new tile, choose <b>Resize</b> (wide looks best), and make sure <b>Turn live tile on</b> is set. Tiles update every 30 minutes.</li></ol>' +
    '</body></html>';
}

function pinPage(origin, key, name) {
  const t = TILES[name];
  const base = origin + '/tile/' + key + '/' + name + '/';
  const polls = t.faces.map((_, i) => (i ? 'polling-uri' + (i + 1) : 'polling-uri') + '=' + base + (i + 1)).join(';');
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="X-UA-Compatible" content="IE=edge">' +
    '<title>' + html(t.label) + '</title>' +
    '<meta name="application-name" content="' + html(t.label) + '">' +
    '<meta name="msapplication-TileColor" content="' + t.color + '">' +
    '<meta name="msapplication-notification" content="frequency=30;' + html(polls) + ';cycle=1">' +
    '<style>' + PAGE_CSS + 'body{background:' + t.color + '}</style></head><body>' +
    '<h1>' + html(t.label) + '</h1>' +
    '<p>Tap the <b>star</b> at the bottom of Internet Explorer, then the <b>pin</b> icon, then <b>Pin to Start</b>. On Start, press and hold the tile, Resize it, and turn the live tile on.</p>' +
    '<a class="back" href="' + html(origin + '/pin/' + key + '/') + '">\u2190 back to tile list</a>' +
    '</body></html>';
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    // Start screen tiles: /pin/<key>/, /pin/<key>/<name>, /tile/<key>/<name>/<1-5>
    const pin = /^\/(pin|tile)\/([A-Za-z0-9_-]{12,})(?:\/([a-z]+))?(?:\/([1-5]))?\/?$/.exec(url.pathname);
    if (pin) {
      if (!(await tokenIn(pin[2], env.TILE_KEYS))) return new Response('Not found', { status: 404 });
      const [, kind, key, name, n] = pin;
      const page = (body) => new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' } });
      if (kind === 'pin' && !name) return page(listPage(url.origin, key));
      if (!TILES[name]) return new Response('Not found', { status: 404 });
      if (kind === 'pin') return page(pinPage(url.origin, key, name));
      if (!n) return new Response('Not found', { status: 404 });
      const raw = await env.FEED.get('feed');
      let feed = {};
      try { feed = raw ? JSON.parse(raw) : {}; } catch { feed = {}; }
      const [section, i] = TILES[name].faces[Number(n) - 1] || [];
      return new Response(tileXml(section ? tileFace(feed, section, i) : null), {
        headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'private, max-age=600' },
      });
    }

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
