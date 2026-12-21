# Sources and citations

External facts in this repo should point to a primary source where practical. Links were checked for this
documentation pass on 2026-12-21. Terms, limits and support pages can change; check the source before relying
on it for a commercial, legal or safety decision.

## Microsoft and Windows RT

- Windows RT lifecycle and support end dates: https://learn.microsoft.com/en-us/lifecycle/products/windows-rt?view=lifecycle
- Windows 8.1 support ended January 10, 2023: https://support.microsoft.com/en-us/windows/experience/windows-8-1-support-ended-on-january-10-2023
- Creating and using a USB recovery drive for Surface: https://support.microsoft.com/en-us/help/4023512/surface-creating-and-using-a-usb-recovery-drive
- Metro design language background: https://en.wikipedia.org/wiki/Metro_(design_language)
- Microsoft design history post linked from Metro docs: https://blogs.windows.com/windowsdeveloper/2011/02/17/from-transportation-to-pixels/
- Metro documentary, linked not hosted: https://youtu.be/05_AoVW9pEA

## Weather

- Open-Meteo terms, free non-commercial API and CC BY 4.0 data: https://open-meteo.com/en/terms
- Open-Meteo project: https://github.com/open-meteo/open-meteo

Weather attribution used by the board: "Weather data by Open-Meteo.com", linked to https://open-meteo.com/.

## Relay

- Cloudflare Workers KV limits: https://developers.cloudflare.com/kv/platform/limits
- Cloudflare Workers KV pricing: https://developers.cloudflare.com/kv/platform/pricing

The relay is optional and runs in the user's own Cloudflare account. Free-plan limits and pricing are
Cloudflare's to change. The board feed limit in this repo is stricter than KV value limits: 256 KB maximum,
with under 10 KB recommended.

## Project evidence

Claims about cleanup sizes, timing and behavior come from the tested Surface RT described in the README and
[Lessons](LESSONS.md). They are observations from that device, not guarantees for every tablet. Sample people,
places, plans and weather in screenshots are invented unless a tile is clearly showing live weather.

## Citation style for contributors

Cite the primary source next to the claim. Prefer Microsoft, Open-Meteo, Cloudflare, standards bodies and
project documentation over blogs. Do not copy text, icons, fonts, screenshots or logos from cited sources into
this repo unless the license clearly allows it and the attribution is included.
