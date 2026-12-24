# Contributing

Welcome, especially if you have an old device in a drawer.

Most wanted:

- **More old devices.** Surface 2 (also RT), Windows Phone-era tablets, old Android tablets in a browser, netbooks.
  Tell us what worked, what broke, and how you set it up.
- **New tiles** that carry detail, not counts. See [docs/TILES.md](docs/TILES.md).
- **Cleanup findings.** If your stick report found a hog we don't handle, open an issue with the sizes (not the
  report itself; it has your Wi-Fi names).

Before you open a pull request:

```sh
npm install
npm run hooks   # once: the checks run before every commit
npm run check   # ES5 parse, personal-data scan, tests
```

The tests need Node 22.22.2 or newer in the 22 line, 24.15 or newer in the 24 line, or 26 and up. Running the relay
only needs Node 20 or newer.

- Browser code stays ES5 (it runs in IE 11). CSS stays IE 11-safe.
- PowerShell stays Constrained Language-safe: cmdlets, operators, string methods; no `Add-Type`.
- Anything that deletes files shows its size first, asks (unless the person chose "Clean everything"), and logs.
- Sample data is fiction. Never add a real person, place, address or account.
- Keep the voice plain and friendly. Lowercase tile labels, sentence-case everything else.

## Documentation standards

- Write for a general user first: what happens, what it deletes, what can be undone, and what to do if unsure.
- Cite primary sources for external facts, support dates, service terms and limits. See
  [docs/SOURCES.md](docs/SOURCES.md).
- Diagrams and screenshots must use invented sample data only. No Microsoft logos, icons, fonts, product photos,
  or copied interface assets.
- Keep the board glanceable. Progressive disclosure beats long scrolls and floating chrome.
- Update [CHANGELOG.md](CHANGELOG.md) for user-visible changes.

## Release checklist for maintainers

1. Confirm `npm run check` passes and the stick zip contains only sample data.
2. Update [CHANGELOG.md](CHANGELOG.md).
3. Run the Release workflow with a version such as `v1.0.0`. It builds `surface-metro-retro-stick.zip`,
   writes a SHA-256 checksum, and publishes the GitHub release.
4. Set repository topics: `surface-rt`, `windows-rt`, `metro-design`, `live-tiles`, `wall-display`,
   `dashboard`, `retro-computing`, `ie11`, `powershell`, `cloudflare-workers`, `open-meteo`.
5. Verify the release asset downloads and the README quick start matches it.
