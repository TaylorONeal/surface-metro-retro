# Metro, and the rules this board keeps

Metro was the design language behind Zune, Windows Phone 7 and 8, Windows 8, and the Xbox 360 dashboard of its
era. Its designers took cues from transit signage and Swiss typography and from the idea that a screen should
show *your stuff*, not the trappings of an operating system. Watch
[*Metro: The Documentary on Microsoft's Boldest Design*](https://youtu.be/05_AoVW9pEA) by David V. Kimball for
the story from the people who made it.

This board tries to be a faithful, affectionate echo of it. The rules it follows:

1. **Content, not chrome.** No borders, shadows, gradients, bevels or glass. The tile *is* the content.
2. **Type does the work.** Big, thin numbers (Segoe UI Light where the device has it), lowercase labels, short
   sentences. Hierarchy comes from size and weight, not boxes.
3. **Flat, confident color.** The Windows 8 accent palette, one color per tile, white text. Color means
   something: red is a blocker that has waited a week, grey is data that's gone stale.
4. **The grid is the decoration.** Square units, consistent gutters, tiles in four sizes. Alignment is what makes
   it beautiful.
5. **Alive, not busy.** Live tiles peek to their next face, but only one moves at a time. The panorama slides
   between screens slowly. Night dims everything but the clock.
6. **Motion has a direction.** Tiles turn in from the right on load, one after another, like the Start screen.
   Faces slide up. The panorama slides left. Easing is fast-out, slow-settle.
7. **Authentically digital.** No fake paper, no fake leather. It's a screen and it looks like one.
8. **Honest.** A tile shows how old its data is. Metro was about trusting what the screen tells you.

What it deliberately doesn't copy: Microsoft's icons, fonts or images. The board uses the system font and draws
everything in CSS. If your device doesn't have Segoe UI, it falls back to Selawik (Microsoft's open source
metric-compatible font, if installed), then Open Sans, then Helvetica.

## Further reading

- [Metro (design language)](https://en.wikipedia.org/wiki/Metro_(design_language)) on Wikipedia.
- [From transportation to pixels](https://blogs.windows.com/windowsdeveloper/2011/02/17/from-transportation-to-pixels/),
  the 2011 Windows Developer Blog post on Metro's transit-sign roots.
