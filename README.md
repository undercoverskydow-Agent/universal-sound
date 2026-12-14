# Universal Audio

A browser-tab audio equalizer proof of concept based on the Universal Audio
product specification. This Milestone 0 implementation uses Manifest V3,
React, TypeScript, and the Web Audio API.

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
npm run dev
npm test
npm run build
```

`npm run dev` is for popup development in a normal browser context. For the
extension build, run `npm run build` and load `dist/` as an unpacked extension
from `chrome://extensions`.

## Load the POC in Chrome

1. Run `npm run build`.
2. Open `chrome://extensions`.
3. Enable Developer mode.
4. Choose "Load unpacked".
5. Select this repository's `dist/` directory.
6. Open a supported YouTube or media tab.
7. Pin and open the Universal Audio extension popup.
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