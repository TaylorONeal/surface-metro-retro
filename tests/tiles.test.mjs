import test from 'node:test';
import assert from 'node:assert/strict';
import { page, text, ALL_TILES } from './helpers.mjs';

function one(type, feed, options = {}, size = 'wide') {
  const w = page({ feed, extra: [`window.RETRO_CONFIG = {layout:[${JSON.stringify({ type, size, options })}]};`] });
  w.Retro.start(w.RETRO_CONFIG);
  return { w, el: w.document.querySelector('.mt-' + type) };
}

test('every tile renders against the sample feed without an error', () => {
  for (const t of ALL_TILES.filter((x) => x !== 'weather')) {
    const { el } = one(t, 'sample');
    assert.ok(el, t);
    assert.equal(el.querySelector('.mt-err'), null, `${t}: ${text(el)}`);
    assert.ok(text(el).length > 3, t);
  }
});

test('next-up drops events that already happened and says when the next one is', () => {
  const past = new Date(Date.now() - 3600000).toISOString();
  const soon = new Date(Date.now() + 40 * 60000).toISOString();
  const { el } = one('next-up', { next: [{ when: past, title: 'Old thing' }, { when: soon, title: 'Standup', prep: 'notes' }] });
  assert.doesNotMatch(text(el), /Old thing/);
  assert.match(text(el), /in 40 min Standup prep: notes/);
});

test('people sorts by drift and skips anyone not yet due', () => {
  const { el } = one('people', { people: [{ name: 'Fine', days_since: 2, cadence_days: 30 }, { name: 'Overdue', days_since: 60, cadence_days: 14 }] });
  const faces = [...el.querySelectorAll('.mt-face')].map(text);
  assert.equal(faces.length, 1);
  assert.match(faces[0], /Overdue/);
});

test('people shows days_since only as a number', () => {
  const { el } = one('people', { people: [{ name: 'Odd', days_since: '45<img src=x onerror=alert(1)>', cadence_days: 7 }, { name: 'Text', days_since: '40', cadence_days: '10' }] });
  assert.equal(el.querySelector('img'), null);
  const faces = [...el.querySelectorAll('.mt-face')].map(text);
  assert.equal(faces.length, 1);
  assert.match(faces[0], /^40 days Text/);
});

test('patterns count hits over the last 14 days', () => {
  const { el } = one('patterns', { patterns: [{ name: 'walk', days: [1, 1, 0, 1] }] }, {}, 'medium');
  assert.match(text(el), /walk 3\/4/);
  assert.equal(el.querySelectorAll('.mt-strip b.on').length, 3);
});

test('missions list every mission and give the ones that need you their own face', () => {
  const { el } = one('missions', { missions: [{ name: 'A', status: 'go' }, { name: 'B', status: 'risk', next: 'call' }] });
  const faces = el.querySelectorAll('.mt-face');
  assert.equal(faces.length, 2);
  assert.match(text(faces[1]), /risk B next: call/);
});

test('framework of the day rotates through the Mirror Palace days', () => {
  const { w, el } = one('framework', null);
  assert.equal(w.RETRO_FRAMEWORKS.days.length, 42);
  assert.match(text(el), /framework of the day/);
});

test('weather draws now, next 12 hours and tomorrow from an Open-Meteo shaped answer', () => {
  const hours = Array.from({ length: 48 }, (_, i) => `2026-01-05T${String(i % 24).padStart(2, '0')}:00`);
  const answer = { current: { time: '2026-01-05T10:00', temperature_2m: 51.4, weather_code: 61 },
    hourly: { time: hours, temperature_2m: hours.map((_, i) => 40 + (i % 24)), precipitation_probability: hours.map(() => 70) },
    daily: { temperature_2m_max: [60, 58], temperature_2m_min: [40, 39], weather_code: [61, 3] } };
  const w = page({ extra: [`window.RETRO_CONFIG = {location:{lat:1,lon:2,name:'testville'},layout:[{type:'weather',size:'wide'}]};`] });
  w.XMLHttpRequest = function () {
    const x = this;
    x.open = () => {}; x.setRequestHeader = () => {};
    x.send = () => { x.readyState = 4; x.status = 200; x.responseText = JSON.stringify(answer); x.onreadystatechange(); };
  };
  w.Retro.start(w.RETRO_CONFIG);
  const t = text(w.document.querySelector('.mt-weather'));
  assert.match(t, /testville 51°/);
  assert.match(t, /rain likely, up to 70%/);
  assert.match(t, /tomorrow 58° cloudy/);
});
