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

## Private details

This repo is public. Nothing private goes in it: no personal contact details, home folder or cloud drive paths, links to private docs, chats or agent sessions, account, organization or payment ids, notes about which account is used where, hosting or DNS account details, names of the owner's private repos, and no private working notes. Working notes means plans, backlogs, progress or status logs, handoffs, session logs, TODO and triage lists, and agent memory. Keep those in a private place and leave at most a one-line pointer here ("kept privately by the maintainer"). Examples come from invented or public sources, never from the owner's own setup retold in generic words. Use `example.com` addresses and `/Users/<you>/` style placeholders.

Turn on the pre-push hook once per clone with `git config core.hooksPath .githooks`; it runs `python3 scripts/check-private-info.py` on what you push and stops the push if anything matches. The `privacy-check` workflow runs the same check on every push and pull request and fails without showing what matched. A file that looks like a working note but is public on purpose (a template, a contributor guide) is listed in `.github/private-notes-allow.txt`. A branch is public as soon as it is pushed, so a fix after the fact still leaves the old commit readable until it is purged.
