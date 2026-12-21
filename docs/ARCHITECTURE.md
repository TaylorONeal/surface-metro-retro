# How it fits together

![Local and relay data paths](assets/data-paths.svg)

```mermaid
flowchart LR
  sources["Your sources<br/>calendar, notes, tasks"] --> agent["Your agent or editor"]
  agent --> feed["feed.json<br/>private"]
  feed --> local["Local mode<br/>feed.js on tablet"]
  feed --> relay["Optional relay<br/>your Cloudflare Worker + KV"]
  local --> board["IE 11 or modern browser<br/>live-tile board"]
  relay --> board
  weather["Open-Meteo"] --> board
  weather --> relay
```


```
 your sources ──> your agent ──> feed.json ──┬──> feed.js on the stick ──> C:\Board\web (local mode)
 (calendar, notes,  (reads with             │
  tasks, journal)    your permission)        └──> PUT /feed ──> your relay (Cloudflare KV) ──> GET /feed (relay mode)

 the tablet: IE 11 kiosk ──> index.html ──> core.js + tiles/*.js ──> one shared feed, one weather call per tile
```

## The page (`web/`)

- `index.html` loads `js/core.js`, every tile, `data/frameworks.js`, then `feed.js`, `config.js` and
  `settings.js` (each optional). It carries the Mark of the Web so IE runs it from disk.
- `js/core.js` (ES5): packs the layout onto the grid (first fit, row by row), spills overflow onto further
  screens and pans between them, gives each tile a context, fetches the feed once for every tile, tracks
  freshness, turns one live tile at a time, handles night and guest mode, and reloads every few hours.
- Config is layered, last wins: `config.js` → `settings.js` (from the stick's `settings.txt`) → URL fragment
  (`#device=…&relay=1&title=…`) → the feed's `board` section.
- `metro.css`: IE 11-safe CSS. `-ms-grid` twins, no custom properties, 2D transforms.

## The stick (`stick/`)

`START.cmd` asks for elevation once and runs `tools/run.ps1 -Mode <mode>`, which runs the steps in order. Every
script dot-sources `tools/common.ps1` (settings, logging, sizes, ask/yes), works in Constrained Language mode,
and logs to `reports/` on the stick. The build copies `web/` into `stick/board/`.

## The relay (`relay/worker.js`)

One Cloudflare Worker: serves the board from `BOARD_ORIGIN` (this repo's `web/` folder on GitHub by default, with file types set by the Worker; no GitHub Pages), proxies
Open-Meteo at `/weather`, and stores one feed in KV behind two token checks (device tokens to read, a write token
to update). Tokens are stored only as SHA-256 hashes.

## Checks

`scripts/check-es5.mjs` parses all browser code as ES5. `scripts/check-public.mjs` blocks personal data.
`tests/` runs the board in jsdom against the sample feed, plus the tooling. CI runs all three, a gitleaks scan
of full history, and a PowerShell parse of every stick script.
