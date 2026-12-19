# Start screen live tiles (Windows 8.1, optional)

The wall board runs full screen. If you also want the board's essentials on the Start screen as live tiles,
the [relay](../relay/README.md) can serve them. This needs the relay; the local-only board can't do it.

## What you'll get

| Tile | Cycles through |
|---|---|
| **now** (pin this first) | today's one thing, next up, top surfacing item, top blocker, the current story |
| today's one thing | your focus |
| next up | the next three items |
| surfacing | the top five surfaced items |
| blockers | the top three blockers |
| the story so far | up to four narratives |

Tiles show short text only. **People and signature are never sent to the Start screen**, and the tile text
can be read by anyone who has the tile key, so keep the key private.

Start with the single rotating **now** tile. Add others only if you miss them.

## Set up the tile key (once)

1. On any computer: `node scripts/pair.mjs`. It prints a token and its hash. The token is your **tile key**.
2. Worker **Settings → Variables and Secrets**: add `TILE_KEYS` (secret) = the hash. More keys later:
   comma-separated hashes. Remove a hash to revoke a key; its tiles stop updating.

The key goes in the address because the Start screen's tile updater can't send headers. It unlocks only the
short tile text above, never the full feed.

## Pin a tile

Windows 8.1 only lets you pin one tile at a time, by hand. A web page's own "pin" button can't do it, and the
board's full-screen kiosk window has no pin control at all, so use the touch browser:

1. From Start, open the **touch** Internet Explorer (the tile), not the board.
2. Go to `https://retro.<your-subdomain>.workers.dev/pin/<tile key>/`. You'll see the list of tiles.
3. Tap **now**. On its page, tap the **star** (favorites) at the bottom, then the **pin** icon, then
   **Pin to Start**.
4. Tap **← back to tile list** on that page to pin the next one. You don't need to close or reopen IE.
5. On Start, press and hold the new tile: **Resize** (medium or wide) and make sure **Turn live tile on** is set.

Tiles poll every 30 minutes. The first update can take a few minutes; until then the tile shows the page title.

## If a tile stays blank

- Open the pin page again in touch IE. If it says "Not found", the key's hash isn't in `TILE_KEYS`.
- Make sure the relay has a feed (`GET /feed` with a device token returns JSON).
- Cleanup scripts on the stick keep IE's cookies and site data, so they won't break tiles or pairing. A manual
  "Delete browsing history" with *Cookies and website data* ticked will unpair the board; avoid that box.
