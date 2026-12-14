# Universal Audio — Chromium Extension

This repository is a **Chrome/Chromium Manifest V3 extension project**, not a
website. `manifest.json` at the repository root is the extension source
manifest. The built, loadable extension is produced in `dist/`; `index.html` is
the extension's popup UI, not a standalone website.

## Current milestone

Milestone 0 validates:

- Chromium tab audio capture.
- Routing captured audio to the browser output.
- One real-time peaking EQ filter.
- Preamp control.
- Audible bypass.
- Safe start and stop behaviour.

## Development

Requires Node.js 20 or newer.

```bash
npm install
npm test
npm run build
```

The build emits the popup page and bundled assets into `dist/` and verifies the
extension package. The root manifest points to the built popup, so either the
repository root or `dist/` can be loaded as an unpacked extension after building.

## Load the POC in Chrome

1. Run `npm run build`.
2. Open `chrome://extensions`.
3. Enable Developer mode.
4. Choose **Load unpacked**.
5. Select this repository's `dist/` directory (recommended). The repository
   root also works after the build.
6. Open a supported YouTube or media tab.
7. Pin and open the Universal Audio extension popup from the browser toolbar.
8. Click "Start processing".
9. Move the frequency, gain, or preamp controls.
10. Enable quick bypass to compare with the original audio.
11. Click "Stop processing" and verify playback remains available.

## Known limitations

- The capture host is the popup, so closing it stops processing.
- Capture is limited to supported browser tabs and may not work with DRM.
- This POC has not been validated on real audio hardware.
- It does not yet persist settings or implement preset storage.
- It does not provide system-wide Windows or Android processing.

See `docs/milestone-0-testing.md` for the manual acceptance checklist.