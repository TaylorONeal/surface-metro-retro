# Lessons learned

What a decade-old tablet taught us, from the reports and logs of actually cleaning one (a Surface RT, model
1516, Windows RT 8.1). Each lesson is already built into the stick; this is the why.

## Space

1. **The biggest hog is invisible.** About 6 GB of Office RT update patches (`.msp`) sat in
   `C:\Windows\Installer`. File Explorer hides the folder, Disk Cleanup ignores it, and the built-in storage
   view lumps it into "system". Only a full walk of the drive found it.
2. **Windows knows which installer files it still needs.** The `LocalPackage` values under
   `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Installer\UserData` list them. Anything not on that list is
   an orphan. If you can't read the list, don't guess: delete nothing.
3. **Superseded patches are the second tier.** Patch state 2 or 4 means a newer patch replaced it. Deleting them
   keeps Office working but can break its Repair. Worth it on a wall board.
4. **Office RT has no uninstall.** Deleting its folders (after taking ownership) is the only way to reclaim that
   space, and only a full reset brings it back. Turn off recommended updates afterwards, or Windows Update keeps
   trying to patch a ghost.
5. **The Windows Update database grows forever.** `DataStore.edb` was about 230 MB of scan history. Stop the
   update services, delete it, and Windows rebuilds a small one.
6. **The search index was the same size again,** for a device that will never search. Turn indexing off.
7. **The page file was 704 MB** on a tablet with 2 GB of RAM running one browser tab. A fixed 256 MB is plenty;
   clear it at shutdown. Hibernation off removes `hiberfil.sys`.
8. **Random-hex folders at the top of `C:\`** (32 characters of 0-9 and a-f) are update installers that never
   cleaned up after themselves. Not malware. Delete them.
9. **SkyDrive's "11 GB" was mostly air.** Online-only placeholders look huge and take almost nothing. The real
   risk is the opposite: delete the local copy while sync is on and you can delete the online files too. Switch
   sync off by policy, restart, and only then delete. The stick enforces that two-run order.
10. **Some space only comes back after a restart:** the page file, files locked by running services, and
    folders Windows was still using. Run the cleanup, restart, and the free space number jumps again.
11. **Leave the recovery partition alone.** It shows up in the report and it's tempting, but it's your way back
    if Windows breaks. A reset from it needs no USB stick.

## Windows Update

12. **Update before you clean, and repeat.** Updates come in rounds that unlock each other, and each round leaves
    downloads, logs and superseded patches. Loop until "no updates" twice in a row, restarting between rounds,
    then clean once.
13. **A stuck update is usually a corrupt cache.** Stop `wuauserv`, `bits` and `cryptsvc`, delete
    `SoftwareDistribution\Download` and the DataStore, start them again, restart.
14. **After the last round, keep updates from ambushing the wall:** no automatic restarts with a user signed in.
    Windows RT 8.1 hasn't had a security update since January 2023, so there's little left to miss.

## Privacy

15. **Every saved Wi-Fi network is a place the tablet remembers,** with its name, in a list anyone can read.
    Forget all but the current one, and clear the network history list in the registry, which keeps its own
    copy.
16. **Location history outlives the location setting.** The provider keeps data under `ProgramData` after you
    switch location off. Take ownership and delete it.
17. **Windows 8.1 ships VPN plug-ins from four vendors** (Check Point, F5, Juniper, SonicWALL) and keeps any VPN
    profile you ever made in `rasphone.pbk` files. A wall board needs none of it.
18. **Telemetry is a dozen switches, not one.** Services (DiagTrack and friends), policies (telemetry, CEIP, app
    inventory, inking and typing data, advertising ID) and scheduled tasks (CEIP, application experience, disk
    diagnostics, power diagnostics, feedback). Miss the tasks and it comes back.
19. **Logs regrow.** Clearing event logs once isn't enough; cap the big ones at 1 MB.

## The board on Windows RT

20. **IE 11 on Windows RT 8.1 can't open many modern HTTPS sites.** It has no ECDHE-RSA cipher suites with
    AES-GCM, so hosts that only offer those (many current CDNs) fail with "This page can't be displayed", with
    TLS 1.2 already on. Cloudflare still accepts ciphers it has. A tiny Cloudflare Worker in front solves it.
21. **Behind a relay, geolocation lies.** Server-side location lands you in whatever city the relay's data center
    is in. Set the board's location by hand.
22. **IE 11 means ES5.** No `fetch`, Promises, arrow functions, `let`/`const`, template strings or classes. No CSS
    custom properties. Grid only as `-ms-grid` with explicit positions and no `grid-gap`. 2D transforms only (no
    `preserve-3d`, so Metro's tile flip becomes a slide). SVG must be built with `createElementNS`. CI parses
    every browser file as ES5 so nothing slips in.
23. **Pages opened from disk need the Mark of the Web.** The `<!-- saved from url=(0014)about:internet -->` line
    lets IE run a local page's scripts without the "allow blocked content" bar.
24. **Kiosk mode is `iexplore -k`,** started from the Startup folder. Wait for Windows to report a working
    internet connection first, not a fixed number of seconds: IE opened offline shows an error page and never
    retries. Windows 8.1 also signs in to the Start screen and runs startup programs on the desktop behind it,
    so sign in straight to the desktop (`Explorer\StartPage\OpenAtLogon = 0`) or the board opens unseen.
25. **Old IE leaks memory.** Restart IE once in the afternoon, restart the tablet once at night, and reload the
    page every few hours. A watchdog every 5 minutes reopens it after any crash.
26. **Never clear IE's cookies or site data on a paired board.** IE's "delete browsing history" with
    everything ticked (or `ClearMyTracksByProcess 255`) wipes the database where pairing lives, and the wall
    goes back to asking to be paired. Clear history and form data only.
27. **Put the pairing in the launch address, not only in the browser.** IE's storage is one "clear history" away
    from empty. The launcher carries the device token in the `#` fragment (never sent to a server), so every
    start re-pairs. A board that asks to be paired after a cleanup is a setup bug, not a user step.
28. **The dashboard is the board, not Start tiles.** We built pinned live tiles and dropped them: kiosk IE can't
    pin, IE allows one pinned site per address, the pin lands in Apps, icons freeze at pin time, and a tile
    without a live poll is a coloured square with a letter. Ten identical squares is not a dashboard.
29. **One button that ends on a working board.** Set up first (minutes), clean second (an hour), restart once,
    and the board comes back by itself. Splitting it into "clean, restart, then set up" meant people stopped
    after the first half and had a clean tablet with no board.
30. **Auto sign-in is the difference between a wall and a lock screen.** Without it, every restart (including the
    nightly one) stops at the password prompt.

## Scripting Windows RT

31. **PowerShell runs in Constrained Language mode.** No `Add-Type`, no arbitrary .NET, limited COM. Stick to
    cmdlets, operators, and methods on plain strings. `reg.exe`, `sc.exe`, `schtasks`, `netsh`, `powercfg`,
    `takeown` and `icacls` do the rest.
32. **Not elevated means silently useless.** Most steps fail quietly without admin rights. Check for the high
    integrity SID (`S-1-16-12288`) first and say so plainly.
33. **One tap beats ten.** Every extra step on a tablet is a chance to stop halfway. One `START.cmd`, one
    `settings.txt`, one "Set up everything", and reports written to the stick so you can read them later.
34. **Don't eject the stick mid-run,** and wait for copies to finish before you pull it from your computer.

## Design

35. **One live tile moves at a time.** A wall where everything animates is a slot machine. Round-robin, one
    every few seconds, reads as calm.
36. **Counts aren't content.** "3 tasks" on a wall tells you nothing. "Send the pitch by tonight because the
    board meets Thursday" tells you what to do. Tiles carry the detail.
37. **Stale data should look stale.** Old devices drop off Wi-Fi. If a tile can't say how old its data is, it
    shouldn't be on the wall.
38. **Old batteries swell.** Keep it on the charger, but watch for a bulging case or a lifting screen, and retire
    it if you see one.
