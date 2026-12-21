# Compatibility

Surface Metro Retro has two parts with different compatibility. The **board** is plain web code and runs in
many old browsers. The **cleanup stick** is Windows PowerShell and is much narrower.

## Tested and intended

| Device or screen | Board | Cleanup stick | Notes |
|---|---:|---:|---|
| Microsoft Surface RT, model 1516, Windows RT 8.1 build 9600 | Yes | Yes | The device this was built and tested on. |
| Surface 2, Windows RT 8.1 | Likely | Likely, not proven here | Same operating system family. Run the read-only report first and share results. |
| Other Windows RT 8.1 tablets | Likely | Use caution | Drivers, storage layout and bundled apps vary. |
| Windows 8.1 or 10 on x86 | Yes | Partial | Board setup ideas may work. Cleanup assumptions were written for RT. Read every script first. |
| Old laptop, netbook, Raspberry Pi, TV browser | Yes | No | Serve or host `dist/web`, open full screen. See the README developer section. |
| Modern desktop or phone browser | Yes | No | Useful for preview and tile development. |
| Windows RT 8.0, Windows Phone, Xbox | Not promised | No | Update RT to 8.1 first if your device supports it. |

## What you need for a Surface RT wall

- The tablet, its charger, and a battery that is not swollen, lifting the screen, or getting hot.
- A USB stick formatted FAT32 or exFAT, large enough for the release zip contents. A small stick is fine.
- Wi-Fi if you want weather or the relay. Local mode can show the board and a local feed without Wi-Fi.
- Your sign-in password if you enable auto sign-in.
- A backup of anything on the tablet you want to keep, stored somewhere else.
- Time. Board setup is minutes. Cleanup can take 30 to 90 minutes, plus Windows Update rounds before it.

## Browser floor

Browser code is deliberately ES5 and IE 11-safe. CI parses every browser file as ES5. CSS keeps `-ms-grid`
twins and avoids custom properties. That is why the same board can run on the tablet and in a modern browser.

## Operating system support status

Windows RT 8.1 is out of support and receives no security updates. Microsoft lists the Windows RT extended
end date in its lifecycle page [1]. Treat the tablet as a wall display, not as a place for banking, work
documents, password managers, or private accounts.

## Recovery

If the tablet will not boot, use Microsoft's Surface recovery guidance [2]. Recovery can erase personal files,
settings and apps, so back up first when you can. This project does not provide Windows images, Microsoft
software, fonts, icons, or recovery media.

## Sources

[1] Microsoft, Windows RT lifecycle: https://learn.microsoft.com/en-us/lifecycle/products/windows-rt?view=lifecycle

[2] Microsoft Support, creating and using a USB recovery drive for Surface: https://support.microsoft.com/en-us/help/4023512/surface-creating-and-using-a-usb-recovery-drive
