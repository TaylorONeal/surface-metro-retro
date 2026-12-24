# Security and privacy

## Keeping personal data out of this repo

This repository holds code, docs and invented sample data only. Real feeds, settings with tokens, stick reports
and device tokens must never be committed, here or in your fork.

- `scripts/check-public.mjs` runs in CI and as a pre-commit hook (`npm run hooks`). It blocks real-looking
  emails, API keys and tokens, private keys, phone numbers, street addresses, `#device=` tokens in URLs, filled-in
  `DEVICE_TOKEN=`/`WRITE_TOKEN=` lines, workers.dev subdomains, and files that should never be committed
  (`web/feed.js`, `feed.json`, `web/config.js`, `stick/reports/`, `stick/token.txt`, `.env`).
- The same check reads the commit messages of the commits being pushed (CI passes the range; locally it is
  `origin/main..HEAD`, and `npm run hooks` also adds a pre-push hook), and refuses agent session or chat links
  there and in files. Committed photos (JPEG, PNG, HEIC) must carry no GPS position in their EXIF data.
- Your own names, domains and relay subdomain go in a **denylist that is never committed**: a gitignored
  `.retro-denylist` file locally, and/or a `RETRO_DENYLIST` repository secret for CI. One term per line. Hits are
  reported as "(hidden)" so CI logs don't leak the term either.
- gitleaks scans the full history on every push and weekly.

## The relay

- Device and write tokens are random (`scripts/pair.mjs`) and stored only as SHA-256 hashes in Worker secrets.
- The device token lives in the URL **fragment** on the tablet, which browsers never send to servers. The page
  sends it only as a bearer header to your own `/feed`.
- Revoke a device by removing its hash from `DEVICE_TOKENS`. Rotate the write token by replacing
  `WRITE_TOKEN_HASH`.
- The relay stores one feed, forwards no cookies, and proxies only the board's static files and Open-Meteo.

## The tablet

Windows RT 8.1 gets no security updates. The hardening step reduces exposure (public network profile, no file
sharing, no SMB1, no remote access, Defender on), but don't put anything on it you couldn't afford to have read.
A stick with `DEVICE_TOKEN` filled in is a key to your feed: keep it private, or blank the token after setup.

## Reporting a problem

If you find a way this project could leak someone's data, please open a GitHub security advisory on this
repository (Security tab, "Report a vulnerability") rather than a public issue.

## Release and supply-chain notes

Release zips should be built by the Release workflow from a checked commit, with the SHA-256 checksum asset
published beside the zip. Users should download only from this repository's Releases page and verify the
checksum when in doubt. Maintainers must never attach a stick built from a private overlay, a real feed, a
filled `settings.txt`, reports, or tokens.
