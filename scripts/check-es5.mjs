#!/usr/bin/env node
// Parses every browser script as ES5 so nothing IE 11 can't run sneaks in (arrow functions, let/const,
// template strings, classes...). Covers web/ and, with --overlay <dir>, a private overlay's web/ too.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
}

export function checkES5(files) {
  const errors = [];
  for (const f of files) {
    try { parse(readFileSync(f, 'utf8'), { ecmaVersion: 5, sourceType: 'script' }); }
    catch (e) { errors.push(`${relative(ROOT, f)}: ${e.message}`); }
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dirs = [join(ROOT, 'web')];
  const i = process.argv.indexOf('--overlay');
  if (i > 0) dirs.push(join(resolve(process.argv[i + 1]), 'web'));
  const files = dirs.filter(existsSync).flatMap(walk).filter((f) => f.endsWith('.js'));
  const errors = checkES5(files);
  if (errors.length) { errors.forEach((e) => console.error(e)); process.exit(1); }
  console.log(`check-es5: ${files.length} files parse as ES5`);
}
