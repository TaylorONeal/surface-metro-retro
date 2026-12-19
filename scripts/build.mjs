#!/usr/bin/env node
// Builds the board and the USB stick.
//   node scripts/build.mjs            dist/web: the board, with the example config and sample feed
//   node scripts/build.mjs --stick    also dist/stick: copy its CONTENTS to the root of a USB stick
//   --overlay <dir>                   copy a private folder's web/ on top (your config.js, feed.js, theme.css)
//   --out <dir>                       write somewhere other than dist/
// The build never writes into tracked folders, so a private overlay can't end up in a commit.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function parseArgs(argv) {
  const o = { overlay: '', out: join(ROOT, 'dist'), stick: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--overlay') o.overlay = resolve(argv[++i] || '');
    else if (argv[i] === '--out') o.out = resolve(argv[++i] || '');
    else if (argv[i] === '--stick') o.stick = true;
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  return o;
}

export function build({ overlay = '', out = join(ROOT, 'dist'), stick = false } = {}) {
  const rel = relative(ROOT, out);
  if (!rel) throw new Error('Refusing to build into the repo root.');
  const inside = !rel.startsWith('..') && !rel.startsWith(sep);
  if (inside && !['dist', 'private'].includes(rel.split(sep)[0])) throw new Error(`Refusing to build into ${rel}: inside the repo only dist/ or private/ (both gitignored).`);

  rmSync(out, { recursive: true, force: true });
  const web = join(out, 'web');
  mkdirSync(web, { recursive: true });
  const local = new Set([join(ROOT, 'web', 'config.js'), join(ROOT, 'web', 'feed.js')]);
  cpSync(join(ROOT, 'web'), web, { recursive: true, filter: (src) => !local.has(src) });
  if (overlay) {
    const ow = join(overlay, 'web');
    if (!existsSync(ow) || !statSync(ow).isDirectory()) throw new Error(`Overlay needs a web/ folder: ${ow}`);
    cpSync(ow, web, { recursive: true });
  }
  if (!existsSync(join(web, 'config.js'))) writeFileSync(join(web, 'config.js'), readFileSync(join(web, 'config.example.js')));
  if (!existsSync(join(web, 'feed.js'))) writeFileSync(join(web, 'feed.js'), readFileSync(join(web, 'feed.example.js')));
  if (existsSync(join(web, 'theme.css'))) {
    const p = join(web, 'index.html');
    writeFileSync(p, readFileSync(p, 'utf8').replace('<link rel="stylesheet" href="metro.css">', '<link rel="stylesheet" href="metro.css">\n<link rel="stylesheet" href="theme.css">'));
  }
  if (stick) {
    const s = join(out, 'stick');
    cpSync(join(ROOT, 'stick'), s, { recursive: true });
    cpSync(web, join(s, 'board'), { recursive: true });
  }
  return { out };
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
}
export { walk };

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const o = parseArgs(process.argv.slice(2));
    build(o);
    console.log(`Built ${relative(process.cwd(), o.out) || o.out}/web${o.stick ? ' and /stick (copy the stick folder\'s contents to a USB stick)' : ''}`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
