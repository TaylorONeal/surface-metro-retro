# Start screen live tile (Windows 8.1, optional)

The wall board runs full screen. If you also want its essentials on the Start screen as a live tile, the
[relay](../relay/README.md) can serve one. This needs the relay; the local-only board can't do it.

## One tile per relay

Internet Explorer keeps one pinned site per address, so a relay gives you **one** live tile. Make it **now**:
it rotates through today's one thing, next up, the top surfacing item, the top blocker and the current story.
If you'd rather it show one topic, pin that topic's page instead:

| Page | Tile cycles through |
|---|---|
| `/pin/<tile key>/` (**now**, the default) | focus, next up, surfacing, blockers, the story so far |
| `/pin/<tile key>/focus` | your focus |
| `/pin/<tile key>/next` | the next three items |
| `/pin/<tile key>/surfacing` | the top five surfaced items |
| `/pin/<tile key>/blockers` | the top three blockers |
| `/pin/<tile key>/stories` | up to four narratives |

Want a second tile? Deploy the same Worker again under another name (another address), with its own
`TILE_KEYS`. Tiles show short text only. **People and signature are never sent to the Start screen**, and the
tile text can be read by anyone who has the tile key, so keep the key private.

## Set up the tile key (once)

1. On any computer: `node scripts/pair.mjs`. It prints a token and its hash. The token is your **tile key**.
2. Worker **Settings → Variables and Secrets**: add `TILE_KEYS` (secret) = the hash. More keys later:
   comma-separated hashes. Remove a hash to revoke a key; its tile stops updating.

The key goes in the address because the Start screen's tile updater can't send headers. It unlocks only the
short tile text above, never the full feed.

## Pin it

A web page's own "pin" button can't do this, and the board's full-screen kiosk window has no pin control at
all, so use the touch browser:

1. From Start, open the **touch** Internet Explorer (the tile), not the board.
2. Go to `https://retro.<your-subdomain>.workers.dev/pin/<tile key>/`.
3. Tap the **star** (favorites) at the bottom, then the **pin** icon, then **Pin to Start**.
4. Windows 8.1 puts it in the **Apps** list, not on Start. On Start, swipe up to **Apps**, press and hold the
   new tile, and tap **Pin to Start**.
5. On Start, press and hold it: **Resize** (wide looks best) and make sure **Turn live tile on** is set.

Topic pages have a **← back to now** link, so you never need to close or reopen IE.

IE saves the tile's icon at pin time, so after an icon change, unpin the tile from Start and Apps and pin it
again.

Tiles poll every 30 minutes. The first update can take a few minutes; until then the tile shows its icon and
name.

## If the tile looks wrong

- **Shows the site's favicon and no text:** it was pinned from a page without the tile tags (for example the
  board itself, which shares the address). Unpin it from Start and from Apps, then pin `/pin/<tile key>/`.
- **No Pin to Start offered:** something from this address is already pinned. Same fix.
- **Blank:** open the pin page again in touch IE. "Not found" means the key's hash isn't in `TILE_KEYS`. Also
  check the relay has a feed (`GET /feed` with a device token returns JSON).
- Cleanup scripts on the stick keep IE's cookies and site data, so they won't break the tile or pairing. A
  manual "Delete browsing history" with *Cookies and website data* ticked will unpair the board; avoid that box.

## Clearing the stock tiles

Removing an app removes its tile, so the stick's cleanup (`REMOVE_APPS=yes`) takes Camera, Photos, Mail, the
Bing apps and the rest off Start. The Store and SkyDrive are part of Windows and stay (`BLOCK_STORE=yes` turns
the Store off). Windows 8.1 doesn't let a script unpin tiles, so for those: on Start, swipe down on each tile
(or right-click) to select several, then **Unpin from Start**. We suggest unpinning Store, SkyDrive and Desktop
(it stays in Apps) too. The README's [Make it clean](../README.md#make-it-clean) has the full checklist.
