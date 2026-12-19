#!/usr/bin/env node
// Keeps personal data out of this public repo. Runs in CI and as a pre-commit hook (npm run hooks).
// Three layers:
//   1. Built-in patterns: real-looking emails, API keys and tokens, private keys, device tokens in URLs.
//   2. A denylist you keep OUT of the repo: a local .retro-denylist file (gitignored) and/or the
//      RETRO_DENYLIST env var (a CI secret), one term per line or comma-separated. Put your names, your
//      domains, your relay subdomain, family names, street names there. The list itself never gets committed.
//   3. Forbidden files: config.js, .env files, anything under private/ or dist/.
// Exit code 1 with file:line for each hit.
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

function trackedFiles(staged) {
  const args = staged ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR'] : ['ls-files', '--cached', '--others', '--exclude-standard'];
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const staged = process.argv.includes('--staged');
  const deny = loadDenylist();
  const hits = scanFiles(trackedFiles(staged), (f) => readFileSync(join(ROOT, f), 'utf8'), deny);
  if (!deny.length) console.log('check-public: no private denylist found (.retro-denylist or RETRO_DENYLIST); built-in patterns only.');
  if (hits.length) {
    for (const h of hits) console.error(`${h.path}:${h.line}  ${h.what}: ${h.match}`);
    console.error(`\ncheck-public: ${hits.length} problem(s). Remove them, or mark a deliberate example line with "check-public: ignore-line".`);
    process.exit(1);
  }
  console.log('check-public: clean');
}
