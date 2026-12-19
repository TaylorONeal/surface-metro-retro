# Disclaimer

Plain-language version first, then the specifics. This is a hobby project made out of affection for a design
language and an old tablet. Read this before you run anything on a device you care about.

**Use at your own risk.** The software is provided "as is", without warranty of any kind (see [LICENSE](LICENSE)).
The authors are not liable for lost data, a device that won't boot, a voided warranty, or anything else that
happens because you ran it.

## The cleanup scripts change your device for good

- They **permanently delete files**: caches, logs, update leftovers, restore points, Windows Installer patch
  files, the local SkyDrive/OneDrive copy (only after sync is switched off), built-in apps, and Office if you
  choose that. There is no undo for a deleted file. **Back up anything you want to keep first.**
- Deleting superseded Office patches can stop Office's Repair option from working. Deleting Office itself on
  Windows RT can only be reversed by a full Windows reset.
- They change system settings: services, scheduled tasks, privacy policies, power settings, the page file, IE
  security zones for local pages, auto sign-in. Auto sign-in means anyone who picks up the tablet is signed in.
  Use it on a device that holds nothing sensitive.
- They were written for and tested on one Microsoft Surface RT (model 1516) on Windows RT 8.1. Other devices
  and versions may behave differently. Read the scripts; they're short and commented.

## Unsupported operating system

Windows RT 8.1 reached the end of extended support on January 10, 2023. It gets no security updates. The kit
reduces what the device exposes (sharing off, remote access off, public network profile), but an unpatched
device should not hold passwords, banking, work data or anything you'd mind losing. Treat it as a picture frame
that happens to run JavaScript.

## Old batteries

These tablets are over a decade old. A swollen lithium battery is a fire risk. If the case bulges, the screen
lifts, or the device gets hot on the charger, unplug it and stop using it. Don't leave it charging unattended on
a soft or flammable surface.

## Your data, your responsibility

The board shows whatever your feed contains. If you put personal information in it, you decide where it's
stored and who can see the wall. The relay, if you use it, runs on your own Cloudflare account under
Cloudflare's terms. Never commit a real feed, device token or write token to a public repository.

The "growth", "patterns" and Mirror Palace framework tiles are reflection prompts. They are not medical,
psychological, legal or financial advice, diagnosis, or therapy. If you're struggling, talk to a person who can
help.

## Trademarks and affiliation

Microsoft, Windows, Windows RT, Surface, Internet Explorer, Office, SkyDrive, OneDrive, Windows Phone, Zune, Xbox
and Segoe are trademarks of the Microsoft group of companies. "Metro" is used here descriptively, for the design
language that shipped under that name. This project is not affiliated with, endorsed by, or sponsored by
Microsoft. It contains no Microsoft code, fonts, icons or images: the board uses whatever system font the device
has (Segoe UI on Windows) and draws everything else in plain CSS.

The Metro documentary linked in the README belongs to its creator and is linked, not hosted or endorsed by
either party. Cloudflare is a trademark of Cloudflare, Inc. Any other names belong to their owners.

## Third-party services

- **Weather:** [Open-Meteo](https://open-meteo.com/), free for non-commercial use. Weather data by
  Open-Meteo.com, licensed under CC BY 4.0. For commercial use, check their terms and get an API plan.
- **Relay (optional):** Cloudflare Workers and KV on your own account, under Cloudflare's terms.
- **Mirror Palace and Personal Signature** (optional tiles) are separate MIT-licensed projects.

The sample feed is fiction. Every person, place and event in it is invented.
