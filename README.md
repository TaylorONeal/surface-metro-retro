# Surface Metro Retro

[![CI](https://github.com/TaylorONeal/surface-metro-retro/actions/workflows/ci.yml/badge.svg)](https://github.com/TaylorONeal/surface-metro-retro/actions/workflows/ci.yml)
[![Secret scan](https://github.com/TaylorONeal/surface-metro-retro/actions/workflows/secret-scan.yml/badge.svg)](https://github.com/TaylorONeal/surface-metro-retro/actions/workflows/secret-scan.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Your old Surface RT was never bad hardware. It was a Metro device that outlived its moment. This puts it back
on the wall as a live-tile mission control, with tiles that surface your next move instead of just your next
meeting.**

![The board on a 1366x768 Surface RT: clock, today's one thing, weather, next up with prep, and a proactive follow-up](docs/screenshot.png)

<p align="center"><img src="docs/screenshot-depth.png" width="49%" alt="The second screen: a week-old blocker in red, a narrative with its chapter and momentum, 14-day pattern strips, a growth edge and mission control"></p>
<p align="center"><sub>Sample feed. Every person and plan on these tiles is invented. The board pans between these two screens.</sub></p>

It comes in two halves:

1. **A USB stick that does the boring part.** Double-tap one file. Option 1 digs out the gigabytes Windows RT
   hides (about 6 GB of old Office patches on the tablet this was built on) and strips telemetry, logs, old
   Wi-Fi networks and VPN leftovers. Option 2 sets the board to open full screen at sign-in and locks the
   tablet down.
2. **A board that does the interesting part.** Flat color, big thin type, live tiles that peek to their next
   face one at a time, and a panorama that slides between screens. Its tiles go past "what's on my calendar" to
   the narratives you're living, the patterns under them, what's blocked, where you're growing, and
   **proactive surfacing**: the thing you didn't ask for but should see right now. On a Surface. Yes, that's
   the pun.

It runs in Internet Explorer 11 on Windows RT 8.1 because that's what the tablet has, and in any browser
newer than that. No app store, no jailbreak, no Linux.

![How it works: prepare, USB stick, tablet, wall](docs/assets/how-it-works.svg)

> **Before you run cleanup:** back up anything you want to keep, plug in the charger, and read
> [DISCLAIMER.md](DISCLAIMER.md). Cleanup permanently deletes files. If the battery is swollen or the screen is
> lifting, stop, unplug, and do not use the tablet.

**New here?** Start with [Compatibility](docs/COMPATIBILITY.md), [FAQ](docs/FAQ.md),
[Troubleshooting](docs/TROUBLESHOOTING.md), and the [documentation map](docs/README.md).

## A love letter to Metro

Metro was Microsoft's 2010 to 2015 design language: Zune, Windows Phone 7, Windows 8, Xbox. It borrowed from
transit signs and Swiss typography and made one bet everyone else was too scared to make: **content over
chrome**. No fake leather, no glossy buttons, no bevels. Just type, color, a grid, and motion with a direction.
Live tiles were the boldest idea in it. Your phone's home screen wasn't a wall of icons waiting for a tap. It
was already telling you things.

Then the platform lost and the idea got quietly folded away. This project is a small, stubborn act of
preservation: the design lives on as long as there are tablets in drawers.

**Watch first:** [*Metro: The Documentary on Microsoft's Boldest Design*](https://youtu.be/05_AoVW9pEA) by
David V. Kimball tells the story through the people who built it. Put it on while the stick runs; the cleanup
takes about as long. More on the design rules this board follows: [docs/METRO.md](docs/METRO.md).

## Pick your path

| You want | Do this | Time |
|---|---|---|
| The board on your Surface RT, sample tiles, no accounts | [Quick start](#quick-start) | 15 min of your attention, an hour of the tablet's |
| Your own tiles: focus, narratives, blockers, surfacing | [Hand it to your agent](#hand-it-to-your-agent) | One conversation, then automatic |
| A live wall that updates on a schedule | [The relay](relay/README.md), a free Cloudflare Worker | 10 min |
| The board on any other screen (old laptop, TV, Raspberry Pi) | `npm run serve` and open it full screen, or host `dist/web` anywhere | 5 min |
| Just the cleanup | [docs/CLEANUP.md](docs/CLEANUP.md) | |
| Check my device first | [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md) | 2 min |
| Fix a problem | [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Start here |

## Quick start

1. **Get the stick files.** Download `surface-metro-retro-stick.zip` from
   [Releases](https://github.com/TaylorONeal/surface-metro-retro/releases), or build it: `npm install && npm run stick`
   (it lands in `dist/stick`). Copy everything in it to the root of a USB stick (FAT32 or exFAT is fine).
2. **Edit `settings.txt`** on the stick on any computer: your city and its latitude and longitude, Fahrenheit or
   Celsius, and whether you want Office deleted (default: ask). That's the only file you ever edit.
3. **Update Windows first, more than once.** On the tablet, run Windows Update, install everything, restart,
   and check again. Repeat until it says nothing is left twice in a row. Updates arrive in rounds, and a tablet
   that sat in a drawer is often several rounds behind. Doing this before the cleanup means the cleanup also
   sweeps away the update leftovers. (The stick's option 6 opens Windows Update for you.)
4. **Plug the stick into the tablet, open it in File Explorer, double-tap `START.cmd`, pick 1 ("Set up
   everything").** Tap Yes when Windows asks for permission. Keep the tablet on the charger.
5. **When the auto sign-in window opens, untick "Users must enter a user name and password"**, tap OK and type
   your password twice. That's the only thing a script can't do for you, and without it the board stops at the
   sign-in screen after every restart.

The board goes up in the first few minutes. The cleanup then runs for 30 to 90 minutes and restarts the tablet
once, and the board comes back by itself. You never have to run anything else.

### What each option does, and doesn't

| Option | Does | Doesn't |
|---|---|---|
| **1 Set up everything** | Option 2, then option 3, then one restart. | Delete your documents or photos. Delete Office unless `settings.txt` says `DELETE_OFFICE=yes`. Clear IE cookies or site data. |
| 2 Set up the wall board | Copies the board to the tablet (or points it at your relay), opens it full screen at sign-in (straight to the desktop, not Start), never sleeps on the charger, daily restart, watchdog, night dimming, lockdown (sharing and remote access off), auto sign-in window if it's not on yet. Shows the board right away. Safe to repeat: it's also the fix for a board that stopped opening. | Clean anything. |
| 3 Clean everything | Deletes orphaned and superseded Office/Windows installer patches, the Windows Update cache and database, temp files, logs, crash dumps, caches, restore points, unneeded built-in apps. Turns off telemetry and (by your settings) location; forgets old Wi-Fi and VPN entries; shrinks the page file. Then restarts. | Set up or touch the board. Delete your documents or photos. Delete Office unless `settings.txt` says `DELETE_OFFICE=yes`. Clear IE cookies or site data. |
| 4 Clean, one step at a time | The same cleaning as 3, but shows each step's size and asks. | Set up the board. |
| 5 Report | A read-only report of where the space went, saved on the stick. | Change anything. |
| 6 Windows Update | Opens Windows Update and explains the repeat-until-empty loop. | Install anything by itself. |
| 7 Copy my feed | Copies `feed.js` or `feed.json` from the stick onto the board. | |
| 8 Undo the board | Removes the board, its tasks and power settings. | Undo cleaning (deleted files are gone). |

Everything it did is written to the stick's `reports` folder. To go back to a normal tablet: `START.cmd`,
option 8. The full walkthrough, every step explained: [docs/CLEANUP.md](docs/CLEANUP.md).

## Make it clean

The stick does the heavy lifting. These last steps are by hand because Windows 8.1 keeps them for you to do.

### Clear out the stock tiles

A wall board doesn't need the Store nagging from the corner. **What the stick removes for you** (`REMOVE_APPS=yes`,
the default): Mail, Calendar, People, the Bing apps (News, Sports, Finance, Travel, Food, Health, Weather), Xbox
games, Music, Video, Skype, Reader, Help+Tips, Camera, Photos, Alarms, Scan, Sound Recorder, Reading List, the
OneNote app and the preinstalled VPN apps. Removing an app removes its tile.

**What stays, and why:** the Store and SkyDrive are part of Windows and can't be uninstalled (`BLOCK_STORE=yes`
turns the Store off; the stick already turns SkyDrive sync off). Windows 8.1 doesn't let a script unpin tiles,
so take them off yourself. **We suggest unpinning:** Store, SkyDrive, Desktop (it's still in Apps), and any
other tile you don't use. On Start, swipe down on a tile (or right-click it) to select it, select the rest the
same way, then tap **Unpin from Start** once. Keep Internet Explorer and PC settings. The board itself doesn't need a Start tile: it opens full
screen at sign-in.

**Pinned the board's page to Start and got a plain icon?** A pinned site only turns live when the page carries
IE 11's tile notification tags and a server answers with tile XML. Even then Windows shows its own text and image
templates, polled every 30 minutes at most, never the page itself. This kit doesn't set up live tiles. The
dashboard is the full-screen board that START.cmd option 2 sets up: it opens by itself at sign-in and comes back
within 5 minutes if it's closed.

### A checklist for a clean wall

- [ ] Windows Update run until it finds nothing, twice in a row, then a restart.
- [ ] `START.cmd` 1. After its restart, `START.cmd` 3 once more finishes what needed a restart (SkyDrive's
      local copy, files that were in use).
- [ ] `START.cmd` 5 afterwards, to see the free space and anything still big.
- [ ] Stock tiles unpinned, as above. Live tiles you keep but don't need: press and hold, **Turn live tile off**.
- [ ] Start background dark and plain (Charms, Settings, Personalize), so Start matches the wall.
- [ ] Sign in with a local account, not a Microsoft account, if you don't need sync (PC settings, Accounts,
      Disconnect). Less syncing, fewer prompts.
- [ ] Desktop taskbar tidied: right-click anything pinned there, **Unpin this program from taskbar**.
- [ ] Never clear IE's **Cookies and website data**: that's where the board's pairing lives.
- [ ] On the charger for good, and look at the case now and then: old batteries swell.
- [ ] Giving it away later? `START.cmd` 8 removes the board; PC settings, Update and recovery, Recovery,
      **Remove everything** wipes the tablet.

## Hand it to your agent

The sample board is a demo. The real one runs on a **feed**: one JSON file that your AI agent writes from the
places you already keep your life (calendar, notes, tasks, email, journals) and refreshes a few times a day.
No agent? Write `feed.json` by hand; it's [short and documented](docs/FEED.md).

Paste this to the agent you already use:

```
Read https://github.com/TaylorONeal/surface-metro-retro and set up my wall board.
Start with docs/FOR-YOUR-AGENT.md. Interview me briefly first, go deeper than my calendar,
and ask before reading any source or writing anything about me.
```

[`docs/FOR-YOUR-AGENT.md`](docs/FOR-YOUR-AGENT.md) is written for that agent. It tells it to:

- **Find the narratives**, not just the tasks: the three to five stories you're living, what chapter each is
  in, and whether it's rising, steady or stalled.
- **Read for patterns** across days, with evidence, before claiming one.
- **Surface proactively**: a follow-up that's due, a pattern repeating, an opening that matches an active
  story, a heads-up, each with a one-line "surfaced because" so you can trust it or argue with it.
- **Name blockers and their age**, with the single move that would unblock each.
- **Hold one growth edge** you're practicing, with this week's evidence, not a score.
- **Prep you, not just remind you**: every upcoming event gets what to bring and why it matters.
- Keep everything private, and ask before it reads anything.

Then your agent either drops `feed.js` on the stick (option 7 copies it onto the tablet) or pushes it to your
relay on a schedule so the wall updates by itself.

## How your data gets to the wall

Short version: **the code is public, your feed never is.** Pick one:

![Local and relay data paths](docs/assets/data-paths.svg)

| | Local (default) | Relay (live) |
|---|---|---|
| Where the board runs | Files on the tablet (`C:\Board\web`), opened from disk | Served by your free Cloudflare Worker |
| Where your feed lives | `feed.js` on the tablet | Your Worker's KV store, readable only with the device's token |
| How it updates | Your agent writes `feed.js` to the stick, you pick option 7 | Your agent runs one `PUT` on a schedule |
| Needs an account | No | Cloudflare (free) |
| Weather | Direct from Open-Meteo, if the tablet's old TLS can reach it | Proxied through the Worker, always works |

I'd start local. It takes zero accounts, and you'll know within a week whether you want the wall live. Move to
the relay when you do, or right away if the weather tile says offline (that's the tablet's 2012-era TLS, and
the relay fixes it).

## The tiles

Grid units are Start screen small tiles: `small` 1x1, `medium` 2x2, `wide` 4x2, `large` 4x4. Anything that
doesn't fit on the first screen becomes a second screen, and the board pans between them.

| Tile | Shows | Feed section |
|---|---|---|
| `clock` | Time, date, how much of the day and week is behind you | none |
| `weather` | Now, next 12 hours, tomorrow | none (Open-Meteo) |
| `focus` | Today's one thing, why it matters, the next physical step | `focus` |
| `next-up` | Upcoming events with prep, not just times | `next` |
| `surfacing` | Proactive cards: follow-ups, patterns, openings, heads-ups, each with why | `surfacing` |
| `blockers` | What's stuck, for how long, what unblocks it. Turns red at a week | `blockers` |
| `narrative` | Your stories: chapter, momentum, last move, next move | `narratives` |
| `patterns` | 14-day strips for the few habits worth watching, with a read | `patterns` |
| `growth` | Your growth edge, how you practice it, this week's evidence, a question | `growth` |
| `missions` | Mission control: every project with go, hold or risk | `missions` |
| `people` | Who'd like to hear from you, sorted by drift. Hidden in guest mode | `people` |
| `note` | A fixed message, like the guest Wi-Fi password | none |
| `framework` | Optional: a thinking framework of the day from [Mirror Palace](https://github.com/TaylorONeal/mirror-palace) | none |
| `signature` | Optional: a mirror from [Personal Signature](https://github.com/TaylorONeal/personal-signature), your own local portrait | `signature` |

Guest mode (`#guest=1` in the URL, or `guest: true` in config) drops personal tiles when someone's over.

Write your own tile in about 20 lines: [docs/TILES.md](docs/TILES.md).

### Honest tiles

Old devices on flaky Wi-Fi drop off the network all the time. Every tile knows when its data arrived. When it
ages, the corner says "3 h ago". When it's stale, the color drains out of the tile. A wall that shows
yesterday's weather with a straight face is worse than no wall.

## What we learned cleaning a 2012 tablet

The full list, with the why behind each fix, is in [docs/LESSONS.md](docs/LESSONS.md). The headlines:

- **6 GB was hiding in `C:\Windows\Installer`**: years of Office RT update patches. File Explorer and Disk
  Cleanup don't show them. The registry knows which ones are still needed; the rest can go.
- **Update first, repeatedly, then clean.** Updates come in rounds and leave gigabytes of leftovers.
- **Every saved Wi-Fi network is a place the tablet remembers.** So is location history. Both get wiped.
- **Windows 8.1 ships VPN plug-ins from four vendors** (Check Point, F5, Juniper, SonicWALL) plus any VPN profiles you ever made. They go too.
- **SkyDrive's "11 GB" was mostly placeholders** taking no real space. Turn sync off before deleting the local
  copy, or you can delete your files online too.
- **IE 11 on Windows RT can't talk to many modern HTTPS hosts** (no ECDHE-RSA with AES-GCM), but it can talk to
  Cloudflare. Hence the relay.
- **PowerShell on Windows RT runs in Constrained Language mode.** No .NET tricks; cmdlets only.
- **Never clear IE's cookies or site data on a paired board.** "Clear everything" in IE unpairs the wall. The
  cleanup clears history and form data only.
- **Windows 8.1 opens startup programs behind the Start screen.** A board that "didn't open" was usually open,
  just hidden. Setup now signs in straight to the desktop.
- **We dropped Start screen live tiles.** Kiosk IE can't pin, IE pins one site per address, icons freeze at pin
  time, and the result was a column of identical tiles. The full-screen board is the dashboard.

## For developers

```sh
npm install
npm run serve      # builds dist/web and serves it at http://127.0.0.1:8080/
npm run check      # ES5 parse of every browser file, personal-data scan, tests
npm run stick      # dist/stick, ready to copy to a USB stick
npm run hooks      # run the checks as a pre-commit hook
```

Browser code is ES5 only (IE 11), and CI enforces it. CSS has no custom properties and keeps `-ms-grid` twins.
How it fits together: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Contributing, especially new old devices:
[CONTRIBUTING.md](CONTRIBUTING.md).

## Keeping it public-safe

This repo holds code and fiction only. `scripts/check-public.mjs` runs in CI and as a pre-commit hook: it blocks
emails, keys, tokens, phone numbers, street addresses, real feed files, stick reports, photos with a GPS position
and the same patterns in commit messages being pushed, plus a private
denylist of your own names and domains that lives in a gitignored file or a CI secret, never in the repo. If
you fork this for yourself, keep your feed and your settings out of the fork. Details: [SECURITY.md](SECURITY.md).

## Documentation

- [Documentation map](docs/README.md)
- [Compatibility](docs/COMPATIBILITY.md)
- [FAQ](docs/FAQ.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Cleanup step by step](docs/CLEANUP.md)
- [Feed format](docs/FEED.md)
- [Relay setup](relay/README.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Sources and citations](docs/SOURCES.md)
- [Changelog](CHANGELOG.md)
- [Support](SUPPORT.md)
- [Contributing](CONTRIBUTING.md)
- [Security and privacy](SECURITY.md)

Suggested GitHub topics for maintainers: `surface-rt`, `windows-rt`, `metro-design`, `live-tiles`,
`wall-display`, `dashboard`, `retro-computing`, `ie11`, `powershell`, `cloudflare-workers`, `open-meteo`.

## License and the fine print

MIT, see [LICENSE](LICENSE). Not affiliated with, endorsed by, or sponsored by Microsoft. Microsoft, Surface,
Windows, Windows RT, Internet Explorer, Office, SkyDrive, OneDrive, Windows Phone, Zune, Xbox and Segoe are
trademarks of the Microsoft group of companies. This project contains no Microsoft code, fonts, icons or
images. The cleanup permanently deletes files and changes system settings on an operating system that no
longer gets security updates. Read [DISCLAIMER.md](DISCLAIMER.md) before you run it.

Weather data by [Open-Meteo.com](https://open-meteo.com/) under CC BY 4.0. Open-Meteo's free API is for
non-commercial use; commercial use needs their paid terms. Cloudflare relay use is under Cloudflare terms.
External claims and terms are cited in [docs/SOURCES.md](docs/SOURCES.md).
