# Third-party notices

## aria2c 1.37.0

- Project: https://github.com/aria2/aria2
- License: GNU General Public License v2.0
- Binary installed at `resources/bin/aria2c.exe` from the matching Windows x64 or ia32 build under `resources/aria2/`.
- Source: https://github.com/aria2/aria2/releases/tag/release-1.37.0

aria2 is distributed as a separate executable process. This application invokes it
through its JSON-RPC interface and does not link aria2 code into the Electron app.

The full GPLv2 text is included in `resources/bin/COPYING`.

## 7zr.exe

- Project: https://www.7-zip.org/
- License: GNU LGPL / 7-Zip license
- Binary: `resources/bin/7zr.exe`
- Used only to extract `.7z` archives as a separate process.

## Electron / Chromium / Node.js

Electron is licensed under the MIT License and bundles Chromium and Node.js with
their own third-party notices. See the `LICENSE` and `LICENSES.chromium.html`
files produced by Electron packaging.
