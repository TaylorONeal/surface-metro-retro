# The relay (optional, about 10 minutes, free)

You need this if either is true:

- **Your device's browser can't open modern HTTPS sites.** Internet Explorer 11 on Windows RT 8.1 shows
  "This page can't be displayed" for many hosts because it can't agree a cipher with them. It *can* talk to
  Cloudflare. The relay sits on Cloudflare and fetches the board and the weather for it.
- **You want your real feed on the wall without putting it in any repo.** The relay keeps your latest feed in
  Cloudflare KV. Your agent uploads it with a write token; only paired devices can read it.

If the stick's local board already works for you (clock, weather and a `feed.js` your agent refreshes on the
device), skip all of this.

## What it does and doesn't do

| Path | What happens |
|---|---|
| `GET /`, `/metro.css`, `/js/...` | Fetched from `BOARD_ORIGIN` (default: this repo's public GitHub Pages copy, which holds code only). |
| `GET /weather?...` | Passed to `api.open-meteo.com` (free, no key). |
| `GET /feed` | Your feed, only with a paired device's token (`Authorization: Bearer ...`). |
| `PUT /feed` | Replaces your feed, only with your write token. Max 256 KB, must be JSON. |

It stores one thing (the latest feed), forwards no cookies, and adds no tracking. Cloudflare sees traffic in
transit, as any CDN would. Delete the Worker and the KV namespace to remove it completely.

## Set it up

1. Sign in or sign up at the Cloudflare dashboard (free plan is plenty).
2. **Storage & Databases → KV → Create namespace**, name it `retro-feed`.
3. **Workers & Pages → Create → Hello World Worker**, name it `retro`, **Deploy**, then **Edit code**. Replace
   everything with [worker.js](worker.js) and **Deploy** again. Its address is
   `https://retro.<your-subdomain>.workers.dev`.
4. Worker **Settings → Bindings → Add → KV namespace**: variable name `FEED`, namespace `retro-feed`.
5. Make two random tokens on any computer, and their hashes:
   ```sh
   node scripts/pair.mjs            # prints a token and its SHA-256 hash; run it twice
   ```
   One is the **device token** (goes on the Surface), one is the **write token** (stays with your agent).
6. Worker **Settings → Variables and Secrets**:
   - `DEVICE_TOKENS` (secret): the device token's hash. More devices later: comma-separated hashes.
   - `WRITE_TOKEN_HASH` (secret): the write token's hash.
   - `BOARD_ORIGIN` (plain text, optional): your fork's GitHub Pages address if you changed the board's code.
7. In the stick's `settings.txt` set:
   ```
   BOARD_URL=https://retro.<your-subdomain>.workers.dev/
   DEVICE_TOKEN=<the device token>
   ```
   and in your board config: `feed: { url: '/feed', 'private': true }` and `weatherUrl: '/weather'`. The stick
   writes both for you when `BOARD_URL` is set.

Test it from IE on the device first: open `https://www.cloudflare.com`. If that loads, the relay will.

## Upload a feed

```sh
curl -X PUT https://retro.<your-subdomain>.workers.dev/feed \
  -H "Authorization: Bearer $RETRO_WRITE_TOKEN" -H "content-type: application/json" \
  --data-binary @feed.json
```

Or `node scripts/push-feed.mjs feed.json` with `RETRO_RELAY` and `RETRO_WRITE_TOKEN` set. Your agent can run
that on a schedule: see [docs/FOR-YOUR-AGENT.md](../docs/FOR-YOUR-AGENT.md).

## Start screen tile (optional)

Set `TILE_KEYS` (secret) to the hash of a tile key from `node scripts/pair.mjs`, then pin from touch IE at
`https://retro.<your-subdomain>.workers.dev/pin/<tile key>/`. IE keeps one pinned site per address, so that's
one live tile per relay; pinning lands it in Apps first. The key unlocks only short tile text; people and
signature are never included. Full steps: [docs/START-TILES.md](../docs/START-TILES.md).

| Path | What happens |
|---|---|
| `GET /pin/<tile key>/` | The pinnable "now" tile page, with how-to steps and topic alternatives. |
| `GET /tile-icon/<70\|150\|wide\|310\|144>.png` | The tile's own icon (so it doesn't pin the favicon). |
| `GET /pin/<tile key>/<name>` | One tile's pin page (live-tile meta tags, back link). |
| `GET /tile/<tile key>/<name>/<1-5>` | Tile XML the Start screen polls every 30 minutes. |

## Revoke

Remove a device's hash from `DEVICE_TOKENS` and it reads nothing. Rotate the write token by changing
`WRITE_TOKEN_HASH`. Revoke a tile key by removing its hash from `TILE_KEYS`.
