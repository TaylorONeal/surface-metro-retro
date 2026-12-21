# Troubleshooting

Start with the least destructive fix. Do not rerun cleanup to fix a board display problem.

## The board did not open after restart

1. Wait a few minutes. The watchdog reopens the board if IE closed or crashed.
2. Plug in a keyboard and press Alt+F4, then the Windows key, to see whether the board was open behind Start.
3. Run `START.cmd` option 2, "Set up the wall board". It is safe to repeat and rewrites board setup.
4. Check auto sign-in. If the tablet stops at sign-in, the board cannot start.
5. Read the newest files in the stick `reports` folder. Do not post reports publicly; they can contain Wi-Fi names.

## The board opens, then disappears

Edge swipes, sleep settings, IE crashes and memory pressure can do this. Option 2 reapplies power, watchdog,
daily restart and IE restart settings. Keep the tablet on its charger. If the case bulges or the device gets
hot, stop using it.

## Weather is offline or stale

Check Wi-Fi first. If other sites also fail in IE, this is likely the old TLS limit described in the relay
guide. Use local mode without weather, or set up [the relay](../relay/README.md). Tiles show data age and go
grey when stale by design.

## My feed did not update

- Local mode: put `feed.js` or `feed.json` at the root of the stick and run option 7.
- Relay mode: confirm the write token, device token hash, Worker bindings and `BOARD_URL`. Rotate tokens if a
  stick with a filled device token was shared.
- Validate the file with `node scripts/feed-check.mjs feed.json` on a computer with Node 20 or newer.
- Keep feeds under 256 KB for the relay. Under 10 KB is a good wall feed.

## Windows Update is stuck

Restart and check again. If it stalls at 0 percent or errors repeatedly, run option 4 and choose only the
Windows Update download cache and database steps, restart, then try Windows Update again. Do not delete Office
as an update fix unless you already decided to remove it.

## Cleanup freed less space than expected

Run option 5 for a read-only report. Some space returns only after restart. SkyDrive or OneDrive local files
are deleted on a later run after sync is off. Run option 3 once more after the first restart if the checklist
in the README says to. Compare report sizes, not File Explorer guesses.

## I removed an app or tile I wanted

Removed built-in apps may return only through Windows reset or recovery, especially on Windows RT. Unpinning a
tile is different from removing the app. Check Apps first. This is why the report and step-by-step cleanup exist.

## IE asks about scripts, first run, or default browser

Run option 2 again. It sets the local-page and prompt settings the board needs. Never clear IE cookies and site
data on a paired relay board; that can remove pairing state. The launcher token fragment can re-pair relay
boards, but do not share that address.

## The tablet will not boot

Stop and use Microsoft Surface recovery guidance [1]. Recovery can erase the device. If BitLocker asks for a
recovery key, it belongs to the Microsoft account used for setup. This project cannot recover encrypted data.

## Reporting a problem

Open an issue with device model, Windows version from `winver`, board mode, option chosen, exact on-screen
message, and the relevant report lines with Wi-Fi names, tokens, addresses and personal feed text removed.
Never run shell commands pasted in issue comments. Maintainers ship fixes as commits or releases.

## Sources

[1] Microsoft Support, creating and using a USB recovery drive for Surface: https://support.microsoft.com/en-us/help/4023512/surface-creating-and-using-a-usb-recovery-drive
