import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { scanText, scanFiles, loadDenylist, imageHasGps, scanImages, commitMessages, scanMessages } from '../scripts/check-public.mjs';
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
  for (const m of ['all', 'cleanall', 'board', 'clean', 'report', 'update', 'feed', 'undo']) {
    assert.match(start, new RegExp(`MODE=${m}`));
    assert.match(read('stick/tools/run.ps1'), new RegExp(`'${m}'`));
  }
  const run = read('stick/tools/run.ps1');
  const cleanall = run.split("'cleanall' {")[1].split('default {')[0];
  assert.doesNotMatch(cleanall, /board-setup|harden/, 'clean everything must not set up the board');
  const all = run.split("'all' {")[1].split("'cleanall' {")[0];
  assert.ok(all.indexOf('board-setup.ps1') < all.indexOf('CleanAll'), 'set up everything does the board before the cleanup');
  assert.match(all, /Cancelable/, 'set up everything shows a cancel countdown');
  assert.match(all, /Restart /, 'set up everything counts down the restart');
  assert.match(run, /'STEP ' \+ \$script:Step \+ ' OF '/, 'steps are numbered');
  assert.match(read('stick/tools/common.ps1'), /function Countdown/);
  // Steps run through run.ps1 get their own script scope, so the report path must be global or their lines are lost.
  assert.match(read('stick/tools/common.ps1'), /function Say\(\$text\) \{ Write-Host \$text; Add-Content -Path \$global:RetroLog/);
  for (const f of ['run', 'clean', 'privacy', 'investigate', 'board-setup', 'harden', 'installer-cleanup'])
    assert.doesNotMatch(read(`stick/tools/${f}.ps1`), /Add-Content -Path \$script:Log|\+ \$script:Log\)/, f);
  assert.match(start, /20 to 40 seconds/, 'START says the permission box is slow to appear');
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

test('check-public: chosen public links are not flagged, the rest of the line still is', async () => {
  const { scanText } = await import('../scripts/check-public.mjs');
  const links = ['https://github.com/Zebulon/board'];
  assert.equal(scanText('x', 'see https://github.com/Zebulon/board for code', ['zebulon'], links).length, 0);
  assert.equal(scanText('x', 'see https://github.com/Zebulon/board, by Zebulon', ['zebulon'], links).length, 1);
});


test('board setup survives the things that broke a real wall: hidden startup, slow Wi-Fi, % in the address', () => {
  const t = read('stick/tools/board-setup.ps1');
  assert.match(t, /OpenAtLogon \/t REG_DWORD \/d 0/, 'sign in to the desktop, not Start');
  assert.match(t, /IPv4Connectivity -eq ''Internet''/, 'hosted board waits for the internet');
  assert.match(t, /\$open\.Replace\('%', '%%'\)/, '% doubled in the .cmd launcher');
  assert.match(t, /'device=' \+ \$token/, 'the device token rides in every launch');
  assert.doesNotMatch(read('relay/worker.js'), /\/pin\/|TILE_KEYS/, 'Start screen tiles are gone');
});

test('relay serves board files from the repo with real file types and falls back to the examples', async () => {
  const worker = (await import('../relay/worker.js')).default;
  const seen = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u) => {
    seen.push(String(u));
    if (String(u).endsWith('/config.js') || String(u).endsWith('/settings.js')) return new Response('nope', { status: 404 });
    return new Response('x', { status: 200, headers: { 'content-type': 'text/plain', 'content-security-policy': "default-src 'none'; sandbox", 'set-cookie': 'a=b' } });
  };
  try {
    const env = {};
    const page = await worker.fetch(new Request('https://retro.example.workers.dev/'), env);
    assert.equal(page.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.equal(page.headers.get('content-security-policy'), null);
    assert.equal(page.headers.get('set-cookie'), null);
    assert.ok(seen[0].startsWith('https://raw.githubusercontent.com/') && seen[0].endsWith('/web/index.html'));
    const cfg = await worker.fetch(new Request('https://retro.example.workers.dev/config.js'), env);
    assert.equal(cfg.status, 200);
    assert.ok(seen.some((u) => u.endsWith('/config.example.js')));
    assert.equal((await worker.fetch(new Request('https://retro.example.workers.dev/settings.js'), env)).status, 200);
    assert.equal((await worker.fetch(new Request('https://retro.example.workers.dev/package.json.bak'), env)).status, 404);
    const css = await worker.fetch(new Request('https://retro.example.workers.dev/metro.css'), { BOARD_ORIGIN: 'https://mine.example/board/' });
    assert.equal(css.headers.get('content-type'), 'text/css; charset=utf-8');
    assert.equal(seen[seen.length - 1], 'https://mine.example/board/metro.css');
  } finally { globalThis.fetch = realFetch; }
});

// A tiny little-endian TIFF block: IFD0 with one entry (GPSInfo 0x8825), then a GPS IFD with the given tags.
function exifBlock(gpsTags) {
  const b = Buffer.alloc(8 + 2 + 12 + 4 + 2 + gpsTags.length * 12 + 4);
  b.write('II', 0, 'latin1'); b.writeUInt16LE(42, 2); b.writeUInt32LE(8, 4);
  b.writeUInt16LE(1, 8); b.writeUInt16LE(0x8825, 10); b.writeUInt16LE(4, 12); b.writeUInt32LE(1, 14); b.writeUInt32LE(26, 18);
  b.writeUInt16LE(gpsTags.length, 26);
  gpsTags.forEach((t, i) => { b.writeUInt16LE(t, 28 + i * 12); b.writeUInt16LE(5, 30 + i * 12); b.writeUInt32LE(1, 32 + i * 12); });
  return b;
}
const jpeg = (tiff) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 0]), Buffer.from('Exif\0\0', 'latin1'), tiff, Buffer.from([0xff, 0xd9])]);

test('check-public: photos with an EXIF GPS position are refused, others pass', () => {
  assert.equal(imageHasGps(jpeg(exifBlock([0, 1, 2, 3, 4]))), true);
  assert.equal(imageHasGps(jpeg(exifBlock([0]))), false);
  assert.equal(imageHasGps(Buffer.from([0xff, 0xd8, 0xff, 0xd9])), false);
  assert.equal(imageHasGps(Buffer.concat([Buffer.from('\x89PNG....eXIf', 'latin1'), exifBlock([2, 4])])), true);
  const hits = scanImages(['a.jpg', 'b.png', 'notes.md'], (f) => (f === 'a.jpg' ? jpeg(exifBlock([2])) : Buffer.from('plain')));
  assert.deepEqual(hits.map((h) => h.path), ['a.jpg']);
});

test('check-public: commit messages in the pushed range are scanned for the same patterns and session links', () => {
  const link = 'https://claude.ai/code/' + 'session_' + 'abc123XYZ';
  const git = () => `aaaa1111aaaa1111aaaa1111aaaa1111aaaa1111\x00fix: tidy\n\nCo-Authored-By: Bot <noreply@anthropic.com>\n\x1e\nbbbb2222bbbb2222bbbb2222bbbb2222bbbb2222\x00more\n\n${link}\nping someone@mailhost.invalid\n\x1e\n`; // check-public: ignore-line
  const msgs = commitMessages('main..HEAD', git);
  assert.equal(msgs.length, 2);
  const hits = scanMessages(msgs, [], []);
  assert.deepEqual(hits.map((h) => h.what).sort(), ['agent session or chat link', 'email address']);
  assert.ok(hits.every((h) => h.path === 'commit bbbb2222bbbb message'));
  assert.deepEqual(commitMessages('0000000000000000000000000000000000000000..abc', git), []);
  assert.deepEqual(commitMessages(null, git), []);
});
