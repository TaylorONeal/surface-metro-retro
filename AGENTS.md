# Notes for coding agents

- Browser code in `web/` must parse as ES5 (`node scripts/check-es5.mjs`): no arrow functions, let/const,
  template strings, classes, fetch or Promise. It runs in IE 11 on Windows RT 8.1.
- CSS: no custom properties; keep `-ms-` twins for grid and transforms; no 3D transforms.
- Stick PowerShell runs in Constrained Language mode: cmdlets, operators and string methods only. Every script
  dot-sources `tools/common.ps1` and logs with `Say`. Anything destructive shows a size and goes through `Ask`.
- Never commit personal data. `npm run check` before every commit; it includes `scripts/check-public.mjs`.
  Sample data is invented.
- Escape every feed value with `ctx.esc` in tiles.
- If you're helping someone set up *their* board (not change this code), read `docs/FOR-YOUR-AGENT.md`.
