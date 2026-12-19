# The feed

One JSON document feeds every mission-control tile. Every section is optional: a tile whose section is missing
shows a friendly empty state. Dates are ISO 8601 (`2026-03-02T09:30:00-08:00`, or `2026-03-02` for a day).
Check a feed with `node scripts/feed-check.mjs feed.json`.

The sample in [web/feed.example.js](../web/feed.example.js) is a complete, invented example.

```json
{
  "updated": "2026-03-02T07:30:00-08:00",

  "board": {
    "title": "kitchen",
    "theme": "purple",
    "location": { "lat": 47.674, "lon": -122.121, "name": "redmond" },
    "layout": [ { "type": "clock", "size": "medium" }, { "type": "focus", "size": "wide" } ]
  },

  "focus": { "title": "...", "why": "...", "next": "...", "story": "..." },
  "next": [ { "when": "2026-03-02T10:00:00-08:00", "title": "...", "prep": "...", "why": "..." } ],
  "surfacing": [ { "kind": "follow-up", "title": "...", "detail": "...", "because": "..." } ],
  "blockers": [ { "title": "...", "since": "2026-02-20", "unblock": "...", "waiting_on": "you" } ],
  "narratives": [ { "title": "...", "chapter": "...", "momentum": "rising", "last": "...", "next": "..." } ],
  "patterns": [ { "name": "...", "days": [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1], "note": "..." } ],
  "growth": { "edge": "...", "practice": "...", "evidence": ["...", "..."], "question": "..." },
  "missions": [ { "name": "...", "status": "go", "last": "...", "next": "..." } ],
  "people": [ { "name": "Ana", "days_since": 41, "cadence_days": 14, "context": "..." } ],
  "signature": { "era": "...", "shift": "...", "voice": "...", "note": "..." }
}
```

| Section | Field | Required | Notes |
|---|---|---|---|
| `updated` | | recommended | When the feed was written. Tiles age and fade from this. |
| `board` | any config key | no | Overrides config: `title`, `theme`, `location`, `layout`, `cols`, `rows`, `night`, `flipSeconds`, `panSeconds`, `guest`. It can't change `feed`. |
| `focus` | `title` | yes | Today's one thing. `why`: what happens if it slips. `next`: a two-minute first step. `story`: which narrative it serves. |
| `next[]` | `title` | yes | `when` (ISO): shown as "in 40 min", "tomorrow". Drops 15 min after it starts. `prep`, `why`. |
| `surfacing[]` | `title` | yes | `kind`: `follow-up`, `pattern`, `opening`, `heads-up`, `nudge`. `detail`. `because`: why it surfaced. |
| `blockers[]` | `title` | yes | `since` (date it got stuck; red at 7 days), `unblock`, `waiting_on`. |
| `narratives[]` | `title` | yes | `chapter`, `momentum` (`rising`, `steady`, `stalled`), `last`, `next`. |
| `patterns[]` | `name` | yes | `days`: 0/1 per day, oldest first, last 14 shown. `note`: what you read in it. |
| `growth` | `edge` | yes | `practice`, `evidence[]` (up to 4 shown), `question`. |
| `missions[]` | `name` | yes | `status`: `go`, `hold`, `risk`. `last`, `next`. |
| `people[]` | `name` | yes | `days_since`, `cadence_days` (default 30), `context`. First names or initials. |
| `signature` | | no | `era`, `shift`, `voice`, `note`. From Personal Signature, or your own words. |

## Where the feed comes from

1. **`feed.js` next to `index.html`** (local mode): `window.RETRO_FEED = { ... };`. The stick copies `feed.js`
   or converts `feed.json` from the stick's root (`START.cmd`, option 7).
2. **`config.feed.url`** (relay mode): fetched every `refreshMinutes` (default 10), with the device token as a
   bearer header when `private` is true. The URL fragment `#device=TOKEN&relay=1` sets this up.

Keep a feed under 256 KB (the relay's limit). A good one is under 10 KB: it's a wall, not a database.
