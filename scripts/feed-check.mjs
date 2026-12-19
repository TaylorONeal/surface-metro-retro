#!/usr/bin/env node
// Validates a feed against docs/FEED.md:  node scripts/feed-check.mjs feed.json
// Also turns a feed.json into the feed.js the local board reads:  node scripts/feed-check.mjs feed.json --js > feed.js
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LISTS = { next: ['title'], surfacing: ['title'], blockers: ['title'], narratives: ['title'], patterns: ['name'], missions: ['name'], people: ['name'] };
const OBJECTS = { focus: ['title'], growth: ['edge'], signature: [] };
const ISO = /^\d{4}-\d\d-\d\d([T ]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?$/;

export function checkFeed(f) {
  const p = [];
  if (!f || typeof f !== 'object' || Array.isArray(f)) return ['feed must be a JSON object'];
  if (f.updated && !ISO.test(f.updated)) p.push('updated should be an ISO date-time');
  for (const [k, req] of Object.entries(LISTS)) {
    if (f[k] == null) continue;
    if (!Array.isArray(f[k])) { p.push(`${k} must be a list`); continue; }
    f[k].forEach((it, i) => req.forEach((r) => { if (!it || !it[r]) p.push(`${k}[${i}] needs ${r}`); }));
  }
  for (const [k, req] of Object.entries(OBJECTS)) {
    if (f[k] == null) continue;
    if (typeof f[k] !== 'object' || Array.isArray(f[k])) { p.push(`${k} must be an object`); continue; }
    req.forEach((r) => { if (!f[k][r]) p.push(`${k} needs ${r}`); });
  }
  (f.next || []).forEach((e, i) => { if (e && e.when && !ISO.test(e.when)) p.push(`next[${i}].when should be ISO, e.g. 2026-03-02T09:30:00-08:00`); });
  (f.blockers || []).forEach((b, i) => { if (b && b.since && !ISO.test(b.since)) p.push(`blockers[${i}].since should be an ISO date`); });
  (f.patterns || []).forEach((x, i) => { if (x && x.days && !Array.isArray(x.days)) p.push(`patterns[${i}].days must be a list of 0/1`); });
  (f.missions || []).forEach((m, i) => { if (m && m.status && !['go', 'hold', 'risk'].includes(m.status)) p.push(`missions[${i}].status must be go, hold or risk`); });
  return p;
}

export function toFeedJs(f) {
  return '/* Written by your agent. Do not commit this file to a public repo. */\nwindow.RETRO_FEED = ' + JSON.stringify(f, null, 1) + ';\n';
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const f = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const p = checkFeed(f);
  if (p.length) { p.forEach((x) => console.error('feed: ' + x)); process.exit(1); }
  if (process.argv.includes('--js')) process.stdout.write(toFeedJs(f));
  else console.error('feed: looks good');
}
