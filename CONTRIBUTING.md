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

- Browser code stays ES5 (it runs in IE 11). CSS stays IE 11-safe.
- PowerShell stays Constrained Language-safe: cmdlets, operators, string methods; no `Add-Type`.
- Anything that deletes files shows its size first, asks (unless the person chose "Clean everything"), and logs.
- Sample data is fiction. Never add a real person, place, address or account.
- Keep the voice plain and friendly. Lowercase tile labels, sentence-case everything else.
