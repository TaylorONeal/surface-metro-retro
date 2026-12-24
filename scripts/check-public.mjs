#!/usr/bin/env node
// Keeps personal data out of this public repo. Runs in CI and as a pre-commit hook (npm run hooks).
// Five layers:
//   1. Built-in patterns: real-looking emails, API keys and tokens, private keys, device tokens in URLs.
//   2. A denylist you keep OUT of the repo: a local .retro-denylist file (gitignored) and/or the
//      RETRO_DENYLIST env var (a CI secret), one term per line or comma-separated. Put your names, your
//      domains, your relay subdomain, family names, street names there. The list itself never gets committed.
//   3. Forbidden files: config.js, .env files, anything under private/ or dist/.
//   4. Commit messages of the commits being pushed, against layers 1 and 2. The range comes from --range A..B, else
//      RETRO_COMMIT_RANGE (CI sets it), else origin/main..HEAD. Older history is left alone.
//   5. Committed photos (JPEG, PNG, HEIC) must carry no GPS position in their EXIF data.
// Exit code 1 with file:line for each hit. --staged checks only staged files; --messages checks only commit messages.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Placeholders that are fine in docs and examples.
const ALLOWED_EMAIL = /@(example\.(com|org|net)|users\.noreply\.github\.com|anthropic\.com)$/i;

export const PATTERNS = [
  { name: 'email address', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, allow: (m) => ALLOWED_EMAIL.test(m) || /^noreply@/i.test(m) || /\.(service|timer|target|socket|mount)$/.test(m) },
  { name: 'GitHub token', re: /\b(ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}/g },
  { name: 'AWS key id', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'Slack token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/g },
  { name: 'OpenAI/Anthropic style key', re: /\bsk-(ant-)?[A-Za-z0-9_-]{20,}/g },
  { name: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { name: 'private key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { name: 'device token in a URL', re: /#device=[A-Za-z0-9_-]{12,}/g },
  { name: 'token in settings', re: /^(DEVICE_TOKEN|WRITE_TOKEN)=[A-Za-z0-9_-]{12,}/gm },
  { name: 'phone number', re: /\b\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g },
  { name: 'bearer token', re: /Bearer [A-Za-z0-9._-]{24,}/g },
  { name: 'workers.dev subdomain', re: /\b[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\b/gi, allow: (m) => /(^|\.)(example|your-subdomain|<)/i.test(m) },
  { name: 'agent session or chat link', re: /\bclaude\.ai\/(code\/session_|chat\/)[A-Za-z0-9_-]+/gi },
  { name: 'home-ish street address', re: /\b\d{2,5} [A-Z][a-z]+ (Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Court|Ct|Boulevard|Blvd)\b/g },
];

const FORBIDDEN_FILES = [/^web\/config\.js$/, /^web\/feed\.js$/, /(^|\/)feed\.json$/, /^stick\/token\.txt$/, /^stick\/reports\//, /(^|\/)\.env(\..*)?$/, /^private\//, /^dist\//, /\.pem$/, /\.key$/];
const SKIP = [/^package-lock\.json$/, /\.(png|jpe?g|gif|ico|woff2?)$/i];

export function loadDenylist(env = process.env, root = ROOT) {
  const terms = [];
  const file = join(root, '.retro-denylist');
  if (existsSync(file)) terms.push(...readFileSync(file, 'utf8').split('\n'));
  if (env.RETRO_DENYLIST) terms.push(...env.RETRO_DENYLIST.split(/[\n,]/));
  return terms.map((t) => t.trim()).filter((t) => t && !t.startsWith('#') && t.length >= 3);
}

export function loadPublicLinks(root = ROOT) {
  const file = join(root, 'scripts', 'public-links.txt');
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').map((t) => t.trim()).filter((t) => t && !t.startsWith('#'))
    .sort((a, b) => b.length - a.length);
}

export function scanText(path, text, deny = [], links = []) {
  const hits = [];
  const lines = text.split('\n');
  const denyRes = deny.map((t) => ({ t, re: new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }));
  lines.forEach((line, i) => {
    if (/check-public: ignore-line/.test(line)) return;
    for (const p of PATTERNS) {
      for (const m of line.matchAll(p.re)) {
        if (p.allow && p.allow(m[0])) continue;
        hits.push({ path, line: i + 1, what: p.name, match: m[0] });
      }
    }
    // Never print the denylisted term itself: CI logs are public too.
    let rest = line;
    for (const l of links) rest = rest.split(l).join(' ');
    for (const d of denyRes) if (d.re.test(rest)) hits.push({ path, line: i + 1, what: 'denylisted term', match: '(hidden)' });
  });
  return hits;
}

export function scanFiles(files, read, deny, links = loadPublicLinks()) {
  const hits = [];
  for (const f of files) {
    if (FORBIDDEN_FILES.some((re) => re.test(f))) { hits.push({ path: f, line: 0, what: 'file must not be committed', match: f }); continue; }
    if (SKIP.some((re) => re.test(f))) continue;
    let text;
    try { text = read(f); } catch { continue; }
    if (text.includes('\u0000')) continue;
    hits.push(...scanText(f, text, deny, links));
  }
  return hits;
}

const IMAGES = /\.(jpe?g|png|heic|heif)$/i;

// Reads one EXIF/TIFF block and says whether its GPS directory holds a latitude or longitude (tags 2 and 4).
function tiffHasGps(b, t) {
  if (t + 8 > b.length) return false;
  const le = b[t] === 0x49 && b[t + 1] === 0x49;
  if (!le && !(b[t] === 0x4d && b[t + 1] === 0x4d)) return false;
  const u16 = (o) => (o + 2 > b.length ? -1 : le ? b.readUInt16LE(o) : b.readUInt16BE(o));
  const u32 = (o) => (o + 4 > b.length ? -1 : le ? b.readUInt32LE(o) : b.readUInt32BE(o));
  const entries = (ifd) => {
    const n = u16(t + ifd);
    const out = [];
    for (let i = 0; n > 0 && i < n && i < 512; i++) {
      const e = t + ifd + 2 + i * 12;
      if (e + 12 > b.length) break;
      out.push({ tag: u16(e), value: u32(e + 8) });
    }
    return out;
  };
  const gps = entries(u32(t + 4)).find((e) => e.tag === 0x8825);
  if (!gps || gps.value <= 0) return false;
  return entries(gps.value).some((e) => e.tag === 2 || e.tag === 4);
}

/** True when an image file's bytes carry an EXIF GPS position. Finds every EXIF block (JPEG APP1, HEIC item, PNG eXIf). */
export function imageHasGps(b) {
  for (const marker of [Buffer.from('Exif\0\0', 'latin1'), Buffer.from('eXIf', 'latin1')]) {
    let at = b.indexOf(marker);
    while (at !== -1) {
      if (tiffHasGps(b, at + marker.length)) return true;
      at = b.indexOf(marker, at + 1);
    }
  }
  return false;
}

export function scanImages(files, readBytes) {
  const hits = [];
  for (const f of files.filter((x) => IMAGES.test(x))) {
    let b;
    try { b = readBytes(f); } catch { continue; }
    if (imageHasGps(b)) hits.push({ path: f, line: 0, what: 'photo has a GPS position in its EXIF data (strip it before committing)', match: f });
  }
  return hits;
}

/** Commit messages as { sha, text }, for a range like A..B. A range from an all-zero sha (a new branch) gives nothing. */
export function commitMessages(range, git = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) {
  if (!range || /^0{40}\.\./.test(range)) return [];
  return git(['log', '--format=%H%x00%B%x1e', range]).split('\x1e').map((r) => r.replace(/^\n+/, '')).filter(Boolean)
    .map((r) => { const [sha, text = ''] = r.split('\x00'); return { sha, text }; });
}

export function scanMessages(messages, deny, links = loadPublicLinks()) {
  return messages.flatMap((m) => scanText(`commit ${m.sha.slice(0, 12)} message`, m.text, deny, links));
}

function defaultRange() {
  const i = process.argv.indexOf('--range');
  if (i !== -1 && process.argv[i + 1]) return process.argv[i + 1];
  if (process.env.RETRO_COMMIT_RANGE) return process.env.RETRO_COMMIT_RANGE;
  try { execFileSync('git', ['rev-parse', '--verify', '--quiet', 'origin/main'], { cwd: ROOT, stdio: 'ignore' }); } catch { return null; }
  return 'origin/main..HEAD';
}

function trackedFiles(staged) {
  const args = staged ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR'] : ['ls-files', '--cached', '--others', '--exclude-standard'];
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const staged = process.argv.includes('--staged');
  const onlyMessages = process.argv.includes('--messages');
  const deny = loadDenylist();
  const hits = [];
  if (!onlyMessages) {
    const files = trackedFiles(staged);
    hits.push(...scanFiles(files, (f) => readFileSync(join(ROOT, f), 'utf8'), deny));
    hits.push(...scanImages(files, (f) => readFileSync(join(ROOT, f))));
  }
  if (!staged) {
    const range = defaultRange();
    const asked = process.argv.includes('--range') || !!process.env.RETRO_COMMIT_RANGE;
    let messages = [];
    try { messages = commitMessages(range); } catch {
      // A range that was asked for must be readable (CI needs full history); the origin/main default may be stale.
      if (asked) hits.push({ path: `commits ${range}`, line: 0, what: 'could not read these commits', match: range });
      else console.log(`check-public: could not read commits in ${range}; commit messages not checked.`);
    }
    if (!range) console.log('check-public: no commit range (no origin/main, RETRO_COMMIT_RANGE or --range); commit messages not checked.');
    hits.push(...scanMessages(messages, deny));
  }
  if (!deny.length) console.log('check-public: no private denylist found (.retro-denylist or RETRO_DENYLIST); built-in patterns only.');
  if (hits.length) {
    for (const h of hits) console.error(`${h.path}:${h.line}  ${h.what}: ${h.match}`);
    console.error(`\ncheck-public: ${hits.length} problem(s). Remove them, or mark a deliberate example line with "check-public: ignore-line".`);
    process.exit(1);
  }
  console.log('check-public: clean');
}
