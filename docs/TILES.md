# Writing a tile

A tile is one ES5 file that registers a type. About 20 lines.

```js
/* tiles/water.js: glasses of water today, from the feed's "water" section: { "glasses": 5, "goal": 8 } */
(function () {
Retro.tile('water', {
  title: 'water',          // shown as the tile's label and in empty states
  color: 'cyan',           // default color; a layout item's color wins
  every: 300,              // seconds between render calls
  freshMinutes: 240,       // older than this and the tile says so; 3x older and it goes grey
  empty: 'No water logged yet',
  defaults: { unit: 'glasses' },
  render: function (ctx) {
    ctx.section('water', function (w) {
      ctx.faces([
        '<div class="mt-name">' + ctx.esc(ctx.title) + '</div><div class="mt-big">' + w.glasses + '</div>' +
          '<div class="mt-sub">of ' + w.goal + ' ' + ctx.esc(ctx.opts.unit) + '</div>',
        '<div class="mt-name">keep going</div><div class="mt-title">' + (w.goal - w.glasses) + ' to go</div>'
      ]);
    });
  }
});
})();
```

Add it to `index.html` (or list it in `config.plugins`) and place it: `{ type: 'water', size: 'medium' }`.

## The ctx you get

| | |
|---|---|
| `ctx.section(name, cb)` | Calls `cb(section, wholeFeed)` with the feed's section, or shows the empty state. Handles freshness for you. |
| `ctx.show(html)` | One face. |
| `ctx.faces([html, ...])` | Several faces: a live tile. The board turns one tile at a time. |
| `ctx.getJSON(url, cb)` / `ctx.getPrivateJSON(url, cb)` | XHR GET, `cb(err, data)`. The private one sends the device token. |
| `ctx.fresh(when)` / `ctx.fail(err)` | Report data time or an error yourself (for tiles that don't use the feed). |
| `ctx.esc(text)` | **Escape everything from the feed.** Feed text is data, never HTML. |
| `ctx.opts`, `ctx.config`, `ctx.size`, `ctx.wide`, `ctx.small` | Options, board config, and the tile's size. |
| `ctx.now()`, `ctx.parseISO(s)`, `ctx.daysSince(s)`, `ctx.ago(ms)` | Time helpers that work in IE 11. |

## Rules

- **ES5 only.** `var`, `function`, string concatenation. `npm run check` will tell you.
- **Escape feed text** with `ctx.esc`. A test checks the built-in tiles for this.
- **Detail over counts.** "3 tasks" is wallpaper. Say which one and why.
- **Lowercase labels** (`.mt-name`), big thin numbers (`.mt-big`, `.mt-huge`), sentence-case titles.

CSS classes you can use: `mt-name`, `mt-huge`, `mt-big`, `mt-sub`, `mt-title`, `mt-light`, `mt-detail`,
`mt-lead`, `mt-meta`, `mt-quiet`, `mt-list`, `mt-bar` (with an `<i style="width:40%">`), `mt-row`, and status
squares `mt-st mt-st-go|hold|risk`. Colors: `cobalt`, `cyan`, `teal`, `emerald`, `lime`, `green`, `magenta`,
`crimson`, `red`, `orange`, `amber`, `yellow`, `violet`, `indigo`, `mauve`, `steel`, `brown`, `sienna`, `olive`,
`taupe`, `black`.
