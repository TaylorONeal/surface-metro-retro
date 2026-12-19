import test from 'node:test';
import assert from 'node:assert/strict';
import { page, text } from './helpers.mjs';

test('pack places tiles first-fit without overlap and reports what does not fit', () => {
  const { Retro } = page({ tiles: [] });
  const out = Retro._.pack([{ size: 'wide' }, { size: 'medium' }, { size: 'medium' }, { size: 'large' }], 8, 4);
  assert.equal(JSON.stringify(out.map((o) => [o.col, o.row, o.w, o.h])), JSON.stringify([[1, 1, 4, 2], [5, 1, 2, 2], [7, 1, 2, 2]]));
  assert.deepEqual([...out.skipped], [3]);
});

test('explicit col/row wins and sizes clamp to the grid', () => {
  const { Retro } = page({ tiles: [] });
  const out = Retro._.pack([{ size: 'medium' }, { size: 'small', col: 1, row: 1 }, { w: 20, h: 1 }], 4, 3);
  assert.deepEqual([out[1].col, out[1].row], [1, 1]);
  assert.equal(out[2].w, 4);
});

test('freshness levels and ago text', () => {
  const { Retro } = page({ tiles: [] });
  const f = Retro._.freshness;
  assert.equal(f(1000, 60000), 'fresh');
  assert.equal(f(120000, 60000), 'aging');
  assert.equal(f(999999, 60000), 'stale');
  assert.equal(f(null, 60000), 'unknown');
  assert.equal(Retro._.ago(30 * 60000), '30 min ago');
  assert.equal(Retro._.ago(5 * 3600000), '5 h ago');
});

test('hash params, night window, ISO parsing', () => {
  const { Retro } = page({ tiles: [] });
  assert.deepEqual({ ...Retro._.hashParams('#device=abc&guest=1&city=new%20york') }, { device: 'abc', guest: '1', city: 'new york' });
  assert.equal(Retro._.isNight(23, [22, 6]), true);
  assert.equal(Retro._.isNight(12, [22, 6]), false);
  assert.ok(!isNaN(Retro._.parseISO('2026-01-05')));
  assert.ok(!isNaN(Retro._.parseISO('2026-01-05T09:30')));
  assert.ok(isNaN(Retro._.parseISO('soon')));
});

test('relay mode points feed and weather at the same host; settings from the fragment apply', () => {
  const { Retro } = page({ tiles: [] });
  const c = Retro._.applyHash({ title: 'start' }, { relay: '1', device: 'x', title: 'kitchen', lat: '1.5', lon: '2', city: 'here' });
  assert.equal(c.feed.url, '/feed');
  assert.equal(c.feed.private, true);
  assert.equal(c.weatherUrl, '/weather');
  assert.equal(c.title, 'kitchen');
  assert.deepEqual({ ...c.location }, { lat: 1.5, lon: 2, name: 'here' });
});

test('the feed board section overrides config but cannot redirect the feed', () => {
  const { Retro } = page({ tiles: [] });
  const c = Retro._.mergeFeedBoard({ title: 'a', feed: { url: '/feed' } }, { board: { title: 'b', feed: { url: 'https://evil.example' } } });
  assert.equal(c.title, 'b');
  assert.equal(c.feed.url, '/feed');
});

test('the sample board mounts, pans across two screens and turns one live tile at a time', () => {
  const w = page({ feed: 'sample', extra: [`window.RETRO_CONFIG = ${JSON.stringify({ cols: 8, rows: 4, layout: [
    { type: 'clock', size: 'medium' }, { type: 'focus', size: 'wide' }, { type: 'weather', size: 'medium', off: true },
    { type: 'next-up', size: 'wide' }, { type: 'surfacing', size: 'wide' }, { type: 'blockers', size: 'medium' },
    { type: 'narrative', size: 'wide' }, { type: 'people', size: 'medium', personal: true }] })};`] });
  const board = w.Retro.start(w.RETRO_CONFIG);
  const doc = w.document;
  assert.equal(doc.querySelectorAll('.mt-grid').length, 2, 'overflow becomes a second screen');
  assert.equal(doc.querySelectorAll('.mt-tile').length, 7);
  assert.equal(doc.querySelector('.mt-weather'), null, 'off tiles stay off');
  assert.match(text(doc.querySelector('.mt-focus')), /tool library pitch/);
  assert.match(text(doc.querySelector('.mt-surfacing')), /surfaced because/);
  assert.match(text(doc.querySelector('.mt-blockers')), /stuck 9 days/);
  assert.ok(doc.querySelector('.mt-blockers').className.includes('mt-hot'), 'week-old blocker turns hot');
  const before = board.ctxs.map((c) => c.ctx.face);
  const turned = board.flipNext();
  assert.ok(turned, 'a live tile turned');
  assert.equal(board.ctxs.filter((c, i) => c.ctx.face !== before[i]).length, 1, 'only one tile moves at a time');
  assert.equal(turned.page, 0, 'only tiles on the visible screen turn');
  board.pan();
  assert.equal(board.page, 1);
  assert.match(doc.getElementById('board').style.transform, /-100%/);
});

test('guest mode leaves personal tiles off the wall', () => {
  const w = page({ hash: '#guest=1', feed: 'sample', extra: [`window.RETRO_CONFIG = {layout:[{type:'people',personal:true},{type:'focus'}]};`] });
  w.Retro.start(w.RETRO_CONFIG);
  assert.equal(w.document.querySelector('.mt-people'), null);
  assert.ok(w.document.querySelector('.mt-focus'));
  assert.ok(w.document.documentElement.className.includes('mt-guest'));
});

test('feed text is escaped, never injected as HTML', () => {
  const w = page({ feed: { focus: { title: '<img src=x onerror=alert(1)>', next: '<b>bold</b>' } }, extra: [`window.RETRO_CONFIG = {layout:[{type:'focus',size:'wide'}]};`] });
  w.Retro.start(w.RETRO_CONFIG);
  const el = w.document.querySelector('.mt-focus');
  assert.equal(el.querySelector('img'), null);
  assert.equal(el.querySelector('.mt-detail b'), null);
  assert.match(text(el), /<img src=x/);
});

test('a missing section shows a friendly empty state, a missing feed says so', () => {
  const w = page({ feed: { updated: new Date().toISOString() }, extra: [`window.RETRO_CONFIG = {layout:[{type:'blockers'}]};`] });
  w.Retro.start(w.RETRO_CONFIG);
  assert.match(text(w.document.querySelector('.mt-blockers')), /Nothing blocked/);
  const w2 = page({ extra: [`window.RETRO_CONFIG = {layout:[{type:'growth'}]};`] });
  w2.Retro.start(w2.RETRO_CONFIG);
  assert.match(text(w2.document.querySelector('.mt-growth')), /No feed/);
});

test('settings.js from the stick sets title, location and units', () => {
  const w = page({ feed: 'sample', extra: [
    `window.RETRO_CONFIG = {layout:[{type:'clock'}]};`,
    `window.RETRO_SETTINGS = {title:'kitchen', city:'oslo', lat:'59.9', lon:'10.7', units:'celsius', night:[23,7]};`] });
  const b = w.Retro.start(w.RETRO_CONFIG);
  assert.equal(b.config.title, 'kitchen');
  assert.equal(b.config.units, 'celsius');
  assert.equal(b.config.location.name, 'oslo');
  assert.equal(w.document.getElementById('title').textContent, 'kitchen');
});

test('stale data drains the color out of a tile', () => {
  const old = new Date(Date.now() - 3 * 86400000).toISOString();
  const w = page({ feed: { updated: old, growth: { edge: 'x' } }, extra: [`window.RETRO_CONFIG = {layout:[{type:'growth'}]};`] });
  w.Retro.start(w.RETRO_CONFIG);
  const el = w.document.querySelector('.mt-growth');
  assert.ok(el.className.includes('mt-stale'));
  assert.match(text(el.querySelector('.mt-age')), /days ago/);
});

test('the periodic reload waits for the network instead of stranding IE on an error page', () => {
  const { reloadWhenReachable } = page({ tiles: [] }).Retro._;
  const timers = []; let reloads = 0; let xhr;
  function X() { xhr = this; this.open = (m, u) => { this.url = u; }; this.send = () => {}; }
  const root = { location: { protocol: 'https:', pathname: '/board', reload: () => { reloads++; } },
    XMLHttpRequest: X, setTimeout: (f, ms) => timers.push(ms) };
  reloadWhenReachable(root);
  assert.match(xhr.url, /^\/board\?alive=\d+$/);
  xhr.onerror();
  assert.deepEqual([reloads, timers[0]], [0, 300000]);
  reloadWhenReachable(root); xhr.status = 200; xhr.onload();
  assert.equal(reloads, 1);
  root.location.protocol = 'file:'; reloadWhenReachable(root);
  assert.equal(reloads, 2);
});
