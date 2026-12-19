import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { scanText, scanFiles, loadDenylist } from '../scripts/check-public.mjs';
import { checkFeed, toFeedJs } from '../scripts/feed-check.mjs';
import { build } from '../scripts/build.mjs';
import { parseRotation } from '../scripts/mirror-palace.mjs';
import { read } from './helpers.mjs';

test('check-public catches emails, keys, tokens, phone numbers and denylisted terms without printing them', () => {
  const hits = scanText('x', 'mail me at someone@gmail.com\nkey sk-ant-abcdefghijklmnopqrstuvwxyz\nDEVICE_TOKEN=abcdefghijklmnop\ncall 555-555-0199\nmy name is Zebulon', ['zebulon']); // check-public: ignore-line
  const what = hits.map((h) => h.what);
  assert.ok(what.includes('email address'));
  assert.ok(what.includes('OpenAI/Anthropic style key'));
  assert.ok(what.includes('token in settings'));
  assert.ok(what.includes('phone number'));
  const deny = hits.find((h) => h.what === 'denylisted term');
  assert.equal(deny.match, '(hidden)');
});

test('check-public allows placeholders and refuses private files', () => {
  assert.equal(scanText('x', 'you@example.com and https://retro.your-subdomain.workers.dev').length, 0);
  const hits = scanFiles(['web/feed.js', 'stick/token.txt', 'feed.json', 'stick/reports/clean.txt'], () => '', []);
  assert.equal(hits.length, 4);
});

test('denylist comes from a gitignored file or the env, never the repo', () => {
  const terms = loadDenylist({ RETRO_DENYLIST: 'alpha, beta\n# note\ngamma' }, '/nonexistent');
  assert.deepEqual(terms, ['alpha', 'beta', 'gamma']);
  assert.match(read('.gitignore'), /\.retro-denylist/);
});

test('the shipped sample feed passes the feed checker', () => {
  const w = { };
  new Function('window', read('web/feed.example.js'))(w);
  assert.deepEqual(checkFeed(JSON.parse(JSON.stringify(w.RETRO_FEED))), []);
});

test('feed checker explains what is wrong', () => {
  const p = checkFeed({ next: [{ when: 'tuesday' }], missions: [{ name: 'x', status: 'meh' }], focus: [] });
  assert.ok(p.some((x) => /next\[0\] needs title/.test(x)));
  assert.ok(p.some((x) => /next\[0\]\.when/.test(x)));
  assert.ok(p.some((x) => /status must be go, hold or risk/.test(x)));
  assert.ok(p.some((x) => /focus must be an object/.test(x)));
  assert.match(toFeedJs({ a: 1 }), /^\/\*.*\*\/\nwindow\.RETRO_FEED = /s);
});

test('build makes the board and a stick with the board inside, and refuses tracked folders', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'retro-')), 'dist');
  build({ out, stick: true });
  for (const f of ['web/index.html', 'web/config.js', 'web/feed.js', 'stick/START.cmd', 'stick/settings.txt', 'stick/tools/run.ps1', 'stick/board/index.html'])
    assert.ok(existsSync(join(out, f)), f);
  assert.match(readFileSync(join(out, 'web/config.js'), 'utf8'), /RETRO_CONFIG/);
  assert.throws(() => build({ out: new URL('../web', import.meta.url).pathname }), /Refusing/);
});

test('mirror palace rotation parser reads week themes and day rows', () => {
  const days = parseRotation('### Week 1: Foundations\n| Day | Framework | Question |\n|---|---|---|\n| Mon | A | Why? |\n| Tue | B | How? |\n');
  assert.deepEqual(days, [{ name: 'A', question: 'Why?', theme: 'Foundations' }, { name: 'B', question: 'How?', theme: 'Foundations' }]);
});

test('every stick script loads the shared helpers and START.cmd reaches every mode', () => {
  const start = read('stick/START.cmd');
  for (const m of ['cleanall', 'board', 'clean', 'report', 'update', 'feed', 'undo']) {
    assert.match(start, new RegExp(`MODE=${m}`));
    assert.match(read('stick/tools/run.ps1'), new RegExp(`'${m}'`));
  }
  const cleanall = read('stick/tools/run.ps1').split("'cleanall'")[1].split("'default'")[0].split('default {')[0];
  assert.doesNotMatch(cleanall, /board-setup|harden/, 'clean everything must not set up the board');
  for (const f of ['investigate', 'update', 'installer-cleanup', 'clean', 'privacy', 'board-setup', 'harden', 'feed', 'undo'])
    assert.match(read(`stick/tools/${f}.ps1`), /common\.ps1/, f);
});

test('settings.txt names every setting the scripts read', () => {
  const settings = read('stick/settings.txt');
  const used = new Set();
  for (const f of ['board-setup', 'harden', 'installer-cleanup', 'clean', 'privacy'])
    for (const m of read(`stick/tools/${f}.ps1`).matchAll(/Setting(?:Yes)? '([A-Z_]+)'/g)) used.add(m[1]);
  for (const name of used) assert.match(settings, new RegExp(`^${name}=`, 'm'), name);
});

test('no cleanup step wipes IE cookies or site storage (that unpairs the board)', () => {
  for (const f of ['clean', 'privacy', 'installer-cleanup']) {
    const t = read(`stick/tools/${f}.ps1`);
    assert.doesNotMatch(t, /WebCache|INetCookies|DOMStore|ClearMyTracksByProcess (255|4351|2\b|3\b)/, f);
  }
});

test('relay builds tile XML from the feed, escapes it, and never sends personal sections', async () => {
  const { tileFace, tileXml } = await import('../relay/worker.js');
  const feed = { focus: { title: 'Send <it>' }, people: [{ name: 'Ana' }],
    blockers: [{ title: 'Lease', since: new Date(Date.now() - 9 * 86400000).toISOString() }] };
  assert.match(tileXml(tileFace(feed, 'focus', 0)), /Send &lt;it&gt;/);
  assert.deepEqual(tileFace(feed, 'blockers', 0), ['stuck 9 days', 'Lease']);
  assert.equal(tileFace(feed, 'people', 0), null);
  assert.match(tileXml(null), /nothing here right now/);
});

test('check-public: chosen public links are not flagged, the rest of the line still is', async () => {
  const { scanText } = await import('../scripts/check-public.mjs');
  const links = ['https://github.com/Zebulon/board'];
  assert.equal(scanText('x', 'see https://github.com/Zebulon/board for code', ['zebulon'], links).length, 0);
  assert.equal(scanText('x', 'see https://github.com/Zebulon/board, by Zebulon', ['zebulon'], links).length, 1);
});

test('relay pin page carries its own tile icons and live-tile polling; icons are real PNGs', async () => {
  const worker = (await import('../relay/worker.js')).default;
  const { createHash } = await import('node:crypto');
  const key = 'abcdefghijklmnop';
  const env = { TILE_KEYS: createHash('sha256').update(key).digest('hex'), FEED: { get: async () => null } };
  const res = await worker.fetch(new Request('https://retro.example.workers.dev/pin/' + key + '/'), env);
  const body = await res.text();
  assert.equal(res.status, 200);
  for (const m of ['msapplication-square150x150logo', 'msapplication-wide310x150logo', 'msapplication-TileImage', 'polling-uri=', 'Apps']) assert.ok(body.includes(m), m);
  const png = await worker.fetch(new Request('https://retro.example.workers.dev/tile-icon/150.png'), env);
  const bytes = new Uint8Array(await png.arrayBuffer());
  assert.equal(png.headers.get('content-type'), 'image/png');
  assert.deepEqual(Array.from(bytes.slice(1, 4)), [80, 78, 71]);
  const bad = await worker.fetch(new Request('https://retro.example.workers.dev/pin/wrongwrongwrong/'), env);
  assert.equal(bad.status, 404);
});
