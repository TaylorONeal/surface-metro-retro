# Frequently asked questions

## Is this affiliated with Microsoft?

No. It is an independent hobby and preservation project. Microsoft, Surface, Windows, Windows RT, Internet
Explorer, Office, SkyDrive, OneDrive, Windows Phone, Zune, Xbox and Segoe are trademarks of the Microsoft
group of companies. This repo contains no Microsoft code, fonts, icons or images. See [Disclaimer](../DISCLAIMER.md).

## Do I need an account?

No for local mode. The board and sample feed run from files on the tablet. The optional relay uses your own
Cloudflare account. Weather uses Open-Meteo without a key for non-commercial use, subject to its terms [1].

## Will cleanup delete my documents or photos?

The cleanup is designed to leave Documents, Pictures, Music and Videos alone. It permanently deletes caches,
logs, update leftovers, restore points, installer patches, selected built-in apps, and other items listed in
[Cleanup](CLEANUP.md). It deletes the local SkyDrive or OneDrive copy only after sync is switched off and on a
later run. Office is deleted only if you choose that. Back up first anyway. Deleted files have no undo here.

## Should I delete Office?

Only if you are sure the tablet is now a wall board. On Windows RT, deleting Office can only be reversed by a
full Windows reset. The default is `ask`, and the no-question options treat `ask` as no.

## Why update Windows before cleaning?

Updates arrive in rounds and leave downloads, logs and superseded patches behind. Update until Windows finds
nothing twice in a row, restart between rounds, then clean once. See [Cleanup](CLEANUP.md).

## Is auto sign-in safe?

It is convenient and it means anyone who picks up the tablet is signed in. Use a local account, keep nothing
sensitive on the device, and do not reuse an important password. Windows RT 8.1 is out of support [2].

## Why does weather say offline?

IE 11 on Windows RT cannot agree a modern TLS cipher with many HTTPS hosts. The optional relay on Cloudflare
can fetch weather for it. Local tiles and the clock still work. See [Relay](../relay/README.md).

## Where does my feed live?

Local mode: `feed.js` on the tablet. Relay mode: one feed in your own Cloudflare KV namespace, readable only
with a device token and writable only with a write token. Never commit a real feed or token to a public repo.
See [Feed format](FEED.md) and [Security](../SECURITY.md).

## Can I use it commercially?

The code is MIT licensed. Third-party services have their own terms. In particular, Open-Meteo's free API is
for non-commercial use and its data is CC BY 4.0 with attribution [1]. Cloudflare use is under Cloudflare terms
and limits [3]. Trademark and privacy law still apply. This is not legal advice.

## Can I sell a tablet with this installed?

You can share the MIT code with its license notice. Do not imply Microsoft endorsement, do not include someone
else's feed or tokens, wipe personal data, disclose that Windows RT is unsupported, and check the battery.
If weather or relay services are part of the sale, check their commercial terms first.

## What if the battery is swollen?

Stop. Unplug it and do not use or charge it. A swollen lithium battery is a fire risk. Follow local hazardous
waste guidance for disposal.

## How do I undo it?

Run `START.cmd` option 8 to remove the board, its tasks and power settings. Cleanup deletions and many privacy
changes stay deleted or changed. A full Windows reset is the route back to a stock tablet, and it erases data.

## Sources

[1] Open-Meteo terms: https://open-meteo.com/en/terms

[2] Microsoft, Windows RT lifecycle: https://learn.microsoft.com/en-us/lifecycle/products/windows-rt?view=lifecycle

[3] Cloudflare Workers KV limits: https://developers.cloudflare.com/kv/platform/limits
