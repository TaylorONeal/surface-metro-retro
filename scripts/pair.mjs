#!/usr/bin/env node
// Makes a random token and its SHA-256 hash. The token goes on the device (or to your agent, for the write
// token); only the hash goes into the relay's settings. Run once per token.
import { randomBytes, createHash } from 'node:crypto';
const token = randomBytes(24).toString('base64url');
console.log('token (keep private):  ' + token);
console.log('hash  (for the relay): ' + createHash('sha256').update(token).digest('hex'));
