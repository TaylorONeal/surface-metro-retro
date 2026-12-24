# Changelog

All notable changes to Surface Metro Retro are listed here. Dates use YYYY-MM-DD.

## Unreleased

- Documentation for general users: compatibility, FAQ, troubleshooting, sources, support guidance, diagrams,
  release notes and clearer legal boundaries.
- Release automation can build the stick zip, checksum it, and publish a GitHub release when a maintainer runs it.
- The personal-data check also reads the messages of commits being pushed, refuses agent session links, and
  refuses committed photos that carry a GPS position. CI fetches full history for it; a pre-push hook runs it
  locally.
- The people tile treats `days_since` and `cadence_days` as numbers only.

## 1.0.0 - 2026-12-21

First public release line.

- Metro-style live-tile wall board for Surface RT and other old screens.
- USB stick setup and cleanup kit with report, step-by-step cleanup, board setup, feed copy and undo options.
- Local feed mode with invented sample data.
- Optional Cloudflare Worker relay for live feed updates and weather proxying.
- ES5 browser code for IE 11, tests, personal-data scan, secret scan and fake-fix guard.
- MIT license, disclaimer, security and contributing docs.

Known limits:

- Cleanup was tested on one Surface RT model 1516 running Windows RT 8.1 build 9600.
- Windows RT 8.1 is unsupported and receives no security updates.
- Deleted cleanup files cannot be restored by this project.
