# The cleanup, step by step

What the stick does, in the order it does it, and why. Everything here is in `stick/tools/*.ps1`: short,
commented PowerShell you can read before you run it. Read [DISCLAIMER.md](../DISCLAIMER.md) first: this deletes
files for good.

## Before you start

![Before cleanup safety checklist](assets/safety-checklist.svg)

- **Charger in.** A full run takes 30 to 90 minutes on a Surface RT. The tablet must not sleep or die halfway.
- **Back up** anything on the tablet you care about. The cleanup leaves Documents, Pictures, Music and Videos
  alone, but deletes the local SkyDrive/OneDrive copy (after sync is off) and, if you say so, Office.
- **Know your sign-in password.** Auto sign-in asks for it at the end.
- **Check the version:** Start, type `winver`. The scripts are tested on Windows RT 8.1 (build 9600).

### Stuck on the repair screen, or starting fresh?

If the tablet won't boot, or you'd rather start clean: on the blue recovery screen pick Troubleshoot, then
**Reset your PC**. If it asks for a BitLocker recovery key, it's at account.microsoft.com/devices/recoverykey
under the Microsoft account the tablet was first set up with. If reset fails, Microsoft publishes Surface
recovery images (you need the serial number under the kickstand): copy the image to a FAT32 USB stick, hold
Volume Down while pressing Power, and reset from there. During setup, choose a **local account** ("Create a new
account", then "Sign in without a Microsoft account"): a wall board doesn't need one.

## The order

`START.cmd` option 6 (update, repeat), then **option 1, "Set up everything"**: the board and hardening first
(steps 5 and 6, a few minutes), then the cleanup (steps 2 to 4) with every question taking its suggested answer,
then one restart. The board opens by itself after it. That's the whole job.

The pieces are also there on their own: option 2 sets up the board only (and is the fix for a board that stopped
opening), option 3 cleans only and never touches the board, option 4 is the cleanup with a question before each
step.

## Step 0: Windows Update, until there's nothing left

Do this first, and do it more than once.

1. On the tablet: `START.cmd` option 6, or Control Panel, Windows Update. Check for updates.
2. Install everything offered, important and optional.
3. **Restart**, even if it doesn't ask.
4. Check again. Repeat until it says no updates are available **twice in a row**.

Why more than once: updates arrive in rounds. Some only show up after the round before them is installed and
the tablet has restarted, and a tablet that sat in a drawer for years can be four or five rounds behind. A fully
current Surface RT is on Windows RT 8.1 Update 3, build 9600, with nothing offered.

Why first: every round leaves downloads, logs and superseded patches behind. The cleanup removes exactly those.
Clean first and update after, and you're cleaning twice.

If Windows Update stalls at 0% or fails with an error code, run the cleanup's Windows Update steps (option 4,
"Windows Update download cache" and "Windows Update database"), restart, and try again. That reset fixes most
stuck updates.

After the cleanup, updates stay off the wall: the hardening step stops Windows Update from restarting the tablet
on its own, and with Office gone (if you chose that) there is nothing left for it to patch.

## Step 1: the report (optional, changes nothing)

`START.cmd` option 5 walks the whole drive and writes `reports/report-<date>.txt` on the stick: drive and
partition sizes, the top-level files (page file, hibernation file), known hiding spots with their sizes, saved
Wi-Fi networks and VPN entries, installed apps, the biggest folders and files, folders Windows refused to open,
and what the component store could reclaim. Takes 10 to 30 minutes. Hand the report to your agent if you want a
second opinion before deleting anything. It contains your Wi-Fi names, so don't post it publicly.

## Step 2: the installer cache (the big one)

`stick/tools/installer-cleanup.ps1`

`C:\Windows\Installer` is a hidden folder where Windows keeps a copy of every installer and patch it ever
applied, so it can repair or uninstall later. On Windows RT, Office 2013 RT updates pile up there for years. On
the tablet this was built on it held about 6 GB, invisible to File Explorer and untouched by Disk Cleanup.

1. **Orphans.** It reads the list of packages Windows Installer still references (the `LocalPackage` values
   under `HKLM\...\Installer\UserData`) and deletes `.msp`/`.msi` files nobody references. Safe. If it can't
   read that list (fewer than 10 entries), it stops and deletes nothing.
2. **Superseded Office patches.** Patches Windows marks as replaced by newer ones (state 2 or 4). Office keeps
   working; its Repair button may not.
3. **Windows Update database** (`DataStore.edb`, a couple of hundred MB of scan history). Windows rebuilds it.
4. **Office itself,** only if `DELETE_OFFICE=yes` in `settings.txt`, or `ask` and you type `office`. Windows RT
   has no uninstall for Office, so this takes ownership of the program folders and deletes them, removes the
   Start shortcuts, and stops Windows Update offering Office patches. Only a full Windows reset brings Office
   back. "Set up everything" and "Clean everything" treat `ask` as no.

## Step 3: privacy

`stick/tools/privacy.ps1`. Runs as one block after you type `go` (or automatically in options 1 and 3).

1. **Location off and wiped** (`LOCATION_OFF=yes`): the location service disabled, location policies set, the
   location provider's stored data deleted. The board uses the latitude and longitude from `settings.txt`.
2. **Telemetry off:** DiagTrack, push, error reporting and diagnostic services disabled; telemetry, Customer
   Experience Improvement, app inventory, handwriting and inking data sharing, and advertising ID policies off;
   the scheduled tasks that collect and send that data disabled; queued reports deleted.
3. **Logs wiped and capped:** every event log cleared and the main ones capped at 1 MB; servicing, setup, trace,
   sleep-study, resource-usage and crash files deleted.
4. **Activity history:** recent files, jump lists, prefetch, thumbnails, IE history and saved form data, typed
   paths and run history, and input personalization data. Recent-file tracking off. **IE cookies and site data
   are kept on purpose:** a paired board keeps its pairing there, and wiping them unpairs the wall.
5. **VPN and network history:** VPN and dial-up phonebook entries and their logs; every saved Wi-Fi network
   except the one you're on (`FORGET_OLD_WIFI=yes`); the network history list. Your current Wi-Fi comes back
   as a new Public network.
6. **Search index** off and deleted. A wall board doesn't search.
7. **Page file** set to a fixed 256 MB (it was 704 MB on the test tablet) and cleared at shutdown; hibernation
   off.
8. **Leftovers:** old reset, perf-log and Office setup caches, temp files, update downloads, the Recycle Bin,
   and random-hex folders at the top of `C:\`.
9. **SkyDrive/OneDrive:** sync switched off by policy first. The local copy is only deleted on a **later** run,
   after a restart, so deleting it can never sync a deletion to your files online.

## Step 4: junk

`stick/tools/clean.ps1`. Shows each category's size and asks (Enter takes the suggested answer; "Clean
everything" takes it for you).

Temp files; crash dumps and error reports; servicing and setup logs; web and thumbnail caches; the Recycle Bin;
old Windows copies from the 8 to 8.1 upgrade; random-hex update leftovers; the Windows Update download cache
(services stopped first); Microsoft's own `OfficeRTCleanup.exe` if present; restore points and shadow copies
(deleted and capped at 300 MB); hibernation; built-in apps a wall doesn't need (`REMOVE_APPS=yes`: Mail,
Calendar, People, the Bing apps, Xbox, Music, Video, Skype, Reader, Help, Camera, Photos, Alarms, Scan, Sound Recorder,
Reading List, the OneNote app, the built-in VPN plug-ins, plus the hidden copies Windows keeps to reinstall them;
the Store, Settings and Internet Explorer stay; removed apps take their Start tiles with them, and `BLOCK_STORE=yes` turns the Store off); search indexing; event logs; the installer patch baseline cache
(asks, default no); and the component store cleanup (asks, default no, up to an hour).

## Step 5: the board

`stick/tools/board-setup.ps1`

Copies the board to `C:\Board\web`, writes `settings.js` from `settings.txt`, copies your `feed.js` if the stick
has one, and sets the tablet up as a wall: never sleep on the charger, sign-in goes to the desktop instead of
Start (Windows 8.1 otherwise opens startup programs behind the Start screen, where nobody sees them), no
startup delay and no lock screen picture, IE opens the board full screen (kiosk mode) right after sign-in, no IE
crash-restore, first-run or default-browser prompts, pages opened from disk may run their scripts, a daily
restart (`RESTART_AT`), and the auto sign-in window if auto sign-in isn't already on.

With `BOARD_URL` set it opens your relay instead. The device token rides in the launch address's `#` fragment
on every start, so the board re-pairs itself even if IE's storage is ever cleared, and the launcher waits until
Windows reports a working internet connection (up to 3 minutes) so a slow Wi-Fi after the daily restart can't
leave an error page on the wall. `BOARD_URL` may include a path (`https://relay.example/board`); it's used as
written. With `BOARD_URL` set the stick doesn't need a `board` folder.

If `tools\local.ps1` exists on the stick, it runs at the end of board setup: a place for your own extra steps.
Nothing ships in it.

To get out of the board, plug in a keyboard (the Touch Cover works) and press Alt+F4, then Windows key. The
watchdog reopens it within 5 minutes; to stop that for good, run option 8. Edge swipes are switched off by the
hardening step so a passing hand can't close the board.

## Step 6: hardening

`stick/tools/harden.ps1`

Wi-Fi profile set to Public; file sharing server, SMB1, Remote Assistance and Remote Registry off; Windows
Defender on with a signature update; error reporting off; notifications, Store auto-updates, charms, corner
hot spots and tips off; Windows Update can't restart the tablet; no password when the screen wakes. Then the
self-healing parts: a watchdog that reopens the board every 5 minutes if IE closed or crashed, an IE restart at
2 PM to clear its memory, and night dimming (`DIM_AT`/`BRIGHT_AT`).

## Afterwards

- The tablet restarts two minutes after the cleanup finishes (cancel with `shutdown /a`). Some space only comes
  back after that restart (page file, locked files). The board opens by itself after sign-in.
- Board not showing after a restart? Run option 2. It's safe to repeat and rewrites everything the board needs.
- Reports for every step are in the stick's `reports` folder.
- New feed from your agent: put `feed.js` or `feed.json` on the stick, option 7.
- Back to a normal tablet: option 8. Cleanup and privacy changes stay; the board, its tasks and its power
  settings go.

## Not a Surface RT?

The board runs in any browser from 2013 on. For an old laptop or netbook: install any current Linux, open
`dist/web/index.html` (or your relay URL) in Chromium with `--kiosk`, and you're done. The cleanup scripts are
Windows-only; most of them also work on Windows 8.1 and 10 on x86, but they were written for RT.
