import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

export const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
export const ALL_TILES = ['clock', 'weather', 'focus', 'next-up', 'surfacing', 'blockers', 'narrative', 'patterns',
  'growth', 'missions', 'people', 'note', 'framework', 'signature'];

// A board page in jsdom with core.js and tile scripts loaded. Timers are captured, not run, so tests stay fast
// and can fire them by hand.
export function page({ hash = '', tiles = ALL_TILES, feed = null, extra = [] } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><body><h1 id="title"></h1><main id="board"></main></body>', {
    url: `http://localhost/${hash}`, runScripts: 'outside-only',
  });
  const w = dom.window;
  w.__intervals = [];
  w.setInterval = (fn, ms) => { w.__intervals.push({ fn, ms }); return w.__intervals.length; };
  w.setTimeout = () => 0;
  w.eval(read('web/js/core.js'));
  for (const t of tiles) w.eval(read(`web/js/tiles/${t}.js`));
  w.eval(read('web/data/frameworks.js'));
  if (feed === 'sample') w.eval(read('web/feed.example.js'));
  else if (feed) w.RETRO_FEED = feed;
  for (const src of extra) w.eval(src);
  return w;
}

export const text = (el) => el.innerHTML.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
