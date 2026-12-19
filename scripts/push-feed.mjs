#!/usr/bin/env node
// Uploads a feed to your relay:  RETRO_RELAY=https://retro.<you>.workers.dev RETRO_WRITE_TOKEN=... node scripts/push-feed.mjs feed.json
// Checks the shape first (scripts/feed-check.mjs) so a broken feed never reaches the wall.
import { readFileSync } from 'node:fs';
import { checkFeed } from './feed-check.mjs';

const file = process.argv[2];
const relay = (process.env.RETRO_RELAY || '').replace(/\/$/, '');
const token = process.env.RETRO_WRITE_TOKEN || '';
if (!file || !relay || !token) { console.error('Usage: RETRO_RELAY=... RETRO_WRITE_TOKEN=... node scripts/push-feed.mjs feed.json'); process.exit(1); }
const text = readFileSync(file, 'utf8');
const problems = checkFeed(JSON.parse(text));
if (problems.length) { problems.forEach((p) => console.error('feed: ' + p)); process.exit(1); }
const r = await fetch(relay + '/feed', { method: 'PUT', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: text });
console.log(r.status, await r.text());
if (!r.ok) process.exit(1);
