/* Your board. Copy to config.js and edit (the stick's settings.txt fills in title and location for you).
 * Plain ES5: this runs in IE 11. Nothing here is secret. A device token, if you use one, goes in the URL
 * fragment on the device (#device=...), never in this file.
 *
 * Grid units are Start screen "small tiles". size: small 1x1, medium 2x2, wide 4x2, large 4x4, tall 2x4,
 * strip 4x1. 8 x 4 fits a 1366x768 Surface RT. Tiles are placed in order, first fit, row by row; whatever
 * doesn't fit on the first screen becomes the next screen, and the board pans between screens (panorama).
 * personal: true hides a tile in guest mode (#guest=1). off: true keeps it in the file but off the wall. */
window.RETRO_CONFIG = {
  title: 'start',
  cols: 8,
  rows: 4,
  night: [22, 6],               // dim from 22:00 to 06:00
  flipSeconds: 6,               // one live tile turns every 6 s, round-robin
  panSeconds: 45,               // with more than one screen of tiles, pan to the next every 45 s
  theme: 'dark',                // dark, purple, blue, green
  location: { lat: 47.674, lon: -122.121, name: 'redmond' },
  feed: { url: '', 'private': false, refreshMinutes: 10 },   // empty url = use feed.js next to index.html
  layout: [
    // Screen 1, now: time, the one thing, weather, what's next, what surfaced.
    { type: 'clock', size: 'medium' },
    { type: 'focus', size: 'wide' },
    { type: 'weather', size: 'medium' },
    { type: 'next-up', size: 'wide' },
    { type: 'surfacing', size: 'wide' },
    // Screen 2, depth: what's stuck, the stories, the patterns, the growth edge.
    { type: 'blockers', size: 'medium' },
    { type: 'narrative', size: 'wide' },
    { type: 'patterns', size: 'medium' },
    { type: 'growth', size: 'wide' },
    { type: 'missions', size: 'wide' },
    // Optional, lower priority. Turn on what you use.
    { type: 'people', size: 'medium', personal: true, off: true },
    { type: 'framework', size: 'medium', off: true },
    { type: 'signature', size: 'medium', personal: true, off: true },
    { type: 'note', size: 'small', off: true, options: { label: 'wi-fi', text: 'ask the fridge' } }
  ]
};
