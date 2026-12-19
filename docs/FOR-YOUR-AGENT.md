# For your agent

You are an AI agent, and the person you work for wants their Surface Metro Retro wall board to show *their*
life. This file tells you how to set it up and how to keep it worth looking at. Read it all before you act.

The person reads the wall in two seconds while walking past. Write for that.

## Ground rules

1. **Ask before you read anything.** Name each source you'd like to use (calendar, notes app, task manager,
   email, journal, chat exports, health data) and why. Use only what they approve. "No" is a fine answer; the
   board works with a calendar and a notes file.
2. **Ask before you remember anything about them.** If you keep notes between runs, propose each one with its
   evidence and write it only after a yes.
3. **Never put their data in a public place.** Not in a fork of this repo, not in a public gist, not in an
   issue. The feed lives on their tablet (`feed.js`) or in their own relay's KV store. Run
   `node scripts/check-public.mjs` before any commit to a fork.
4. **Default to less on the wall.** Anyone who walks by can read it. First names or initials for people. Nothing
   medical, financial or intimate unless they explicitly want it there, and even then, prefer a vague phrasing
   ("appointment") over a specific one. Offer guest mode (`#guest=1`) for when people are over.
5. **Say why.** Every surfaced card carries a `because`. Every pattern carries its evidence. If you can't say
   why, don't put it on the wall.
6. **You reflect; you don't diagnose.** Patterns and growth tiles are mirrors, not verdicts. No clinical labels.
   If something they share suggests they're in crisis, stop building dashboards and point them to real help.

## Step 1: a short interview (10 minutes, no more)

Ask these, one or two at a time, and listen for the stories under the answers:

- What are the three to five things you're in the middle of right now, at work and outside it? Which one would
  you most regret letting slide?
- What tends to get stuck? Who or what are you usually waiting on?
- What's a pattern you'd like a heads-up about before it happens again (late nights, skipped workouts, saying
  yes to too much, going quiet on friends)?
- What are you trying to get better at? Not a goal, a skill or a way of being.
- Who would you like to hear from you more often? (Skip if they'd rather not have people on the wall.)
- Where will the tablet hang, and who else sees it?
- Local or live? Local means you'll write `feed.js` and they'll copy it with the stick. Live means a free
  Cloudflare Worker that you update on a schedule ([relay/README.md](../relay/README.md)).

## Step 2: pick the tiles

Start from [web/config.example.js](../web/config.example.js). The first screen is "now": `clock`, `focus`,
`weather`, `next-up`, `surfacing`. The second is "depth": `blockers`, `narrative`, `patterns`, `growth`,
`missions`. Turn on `people` only if they want it. `framework` (Mirror Palace) and `signature` (Personal
Signature) are optional extras for people who already use those tools; offer them last.

You don't need to edit config.js. Put layout, title, theme and location in the feed's `board` section
([FEED.md](FEED.md)) so it travels with the feed.

## Step 3: go deeper than the calendar

A calendar says *when*. The wall should say *what it means*. For each section, here's what good looks like.

### `focus`: today's one thing
Not the most urgent item: the move that pushes their most important story forward and is doable today. `why`
names the consequence of not doing it. `next` is a physical action small enough to start in two minutes
("open the draft, cut the budget table, send"), not a project ("work on pitch").

### `next`: events with prep
For each upcoming event, ask: what should they bring, decide, read or say? Why does this meeting matter to which
story? A dentist appointment gets a leave-by time. A call about a lease gets "bring the two quotes". Drop events
that need nothing and say nothing.

### `narratives`: the stories they're living
Group their projects, threads and goals into three to five arcs. Give each a chapter ("chapter 3: finding a
home"), a momentum (`rising`, `steady`, `stalled`) judged from recent activity, the last real move, and the next
one. Momentum is evidence-based: no activity in two weeks is `stalled` even if the calendar is full of it.

### `patterns`: evidence across days
Pick two to four behaviors they care about and mark each of the last 14 days 1 or 0. Only claim a pattern once
it has repeated (three times, or two weeks running). The `note` says what you see in the strip, including what
lines up with it ("the misses lined up with the evenings you worked late on the pitch"), in plain words, no
judgment.

### `surfacing`: proactive surfacing
The heart of the board. Each refresh, look for things they didn't ask about but would want to see now:

| kind | look for |
|---|---|
| `follow-up` | A promise, thank-you or reply that's overdue. Someone waiting on them. |
| `pattern` | An early sign of a pattern that's about to repeat, while there's still time to do something. |
| `opening` | An opportunity that fits an active story: a deadline that reopened, a person who could help, a free afternoon before something big. |
| `heads-up` | Something coming that needs prep they haven't started: weather against an outdoor plan, a renewal, a birthday. |
| `nudge` | A small kindness to their future self. |

Rules: three to five cards, ranked by how much acting now changes the outcome. Each has a `because` that names
the evidence. Retire a card once it's acted on or stale. Never surface the same thing three refreshes in a row
without changing what you say about it.

### `blockers`: what's stuck and what unsticks it
Anything waiting more than a day: the item, `since` (the date it got stuck; the tile counts days, and turns red
at a week), `unblock` (the single smallest move that would unstick it), and `waiting_on` ("you" is a valid and
important answer).

### `growth`: one edge
One thing they're practicing, how they practice it, three or four pieces of evidence from this week (including
misses, honestly), and one question to sit with. Change the edge only when they say so.

### `missions`: mission control
Every active project with `go` (moving), `hold` (paused on purpose) or `risk` (needs them). Missions at `risk` get
their own face on the tile, so be stingy with that status.

### `people`: drift, not guilt
`days_since` the last real contact and the `cadence_days` they'd like. The tile sorts by how overdue each person
is and skips anyone not due. Add one line of `context` that makes reaching out easy ("ask about the new job").

## Step 4: write and validate the feed

Write JSON in the shape of [FEED.md](FEED.md), then check it:

```sh
node scripts/feed-check.mjs feed.json
```

- **Local:** `node scripts/feed-check.mjs feed.json --js > feed.js`, then save `feed.js` to the root of their
  stick. On the tablet they pick option 7 in `START.cmd`. (Or save `feed.json` and the stick converts it.)
- **Live:** `RETRO_RELAY=... RETRO_WRITE_TOKEN=... node scripts/push-feed.mjs feed.json`. The write token is a
  secret: keep it in your secret store, never in a file you commit.

## Step 5: keep it alive

On a live relay, refresh on a schedule that matches a day: early morning (focus, next, surfacing for the day),
midday (re-rank surfacing, drop what's done), early evening (tomorrow's prep, patterns updated). Set `updated`
to the time you wrote it: the tiles fade when the feed goes stale, which is how they'll know you stopped.

On local, offer a weekly "new feed on the stick" routine.

Every week or so, ask one question: "Which tile did you actually look at this week, and which one did you walk
past?" Cut or fix the ones they walk past.

## Optional: Mirror Palace and Personal Signature

If they already use them:

- [Mirror Palace](https://github.com/TaylorONeal/mirror-palace) gives you a vocabulary for patterns and how to
  pace what you surface. Its framework-of-the-day rotation is already bundled for the `framework` tile
  (`web/data/frameworks.js`, rebuilt with `scripts/mirror-palace.mjs`). Its signal-and-confidence rules are a
  good model for when a `pattern` card is earned.
- [Personal Signature](https://github.com/TaylorONeal/personal-signature) builds a private, local portrait from
  their own exports. If they run it, copy two or three lines of its output into the feed's `signature` section.
  It stays personal: the tile is hidden in guest mode.

Don't install either unasked. They're extras.

## The prompt, if you're starting from zero

If the person pasted only a link, this is the brief:

> Set up my Surface Metro Retro wall board. Read docs/FOR-YOUR-AGENT.md and docs/FEED.md. Interview me for ten
> minutes about what I'm in the middle of, what gets stuck, what patterns I want warning of, what I'm growing
> into, and who I want to keep in touch with. Ask before reading each source. Build a feed that goes deeper than
> my calendar: my stories and their momentum, patterns with evidence, blockers with their age and the move that
> unblocks them, one growth edge, events with prep, and three to five proactively surfaced cards, each with why
> it surfaced. Keep my data private and off anything public. Validate the feed, deliver it the way I choose
> (feed.js on my stick, or a scheduled push to my relay), and check in weekly on which tiles I actually use.
