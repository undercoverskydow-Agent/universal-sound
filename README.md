# Universal Audio — Chromium Extension

This repository is a **Chrome/Chromium Manifest V3 extension project**, not a
website. `manifest.json` at the repository root is the extension source
manifest. The built, loadable extension is produced in `dist/`; `index.html` is
the extension's popup UI, not a standalone website.

## Current milestone

The initial proof of concept established:

- Chromium tab audio capture.
- Routing captured audio to the browser output.
- Basic real-time EQ and preamp controls.
- Safe start and stop behaviour.

The current popup also provides built-in sound profiles, locally saved custom
presets, bass/clarity/treble controls, gentle compression, automatic EQ
headroom, a final limiter, and a **DSP Studio** switch that reveals
independently configurable Bass Control, Bass Boost, Vocal Clarity, compression,
and perceived-loudness modules. Loudness makeup gain is capped at +6 dB before
the output limiter, whose target is −2 dBFS. The Car Cabin profile is a generic
starting point, not measured vehicle correction. Custom presets save DSP mode
and effect parameters too. Processing continues after the popup closes.
Presets and controls are saved locally. When switching tabs, explicitly choose
**Process this tab with the same preset** to move capture; audio capture never
silently follows a tab.

## Development

Requires Chrome/Chromium 116 or newer for offscreen tab-audio processing.
Node.js 20 or newer is required only when rebuilding from source.

```bash
npm install
npm test
npm run build
```

The repository includes a prebuilt extension in `dist/`, so it can be loaded
without installing Node.js or running a build. `npm run build` refreshes those
files after source changes and verifies the extension package. The root
manifest points to the built popup, so either the repository root or `dist/`
can be loaded as an unpacked extension.

## Load the POC in Chrome

1. Extract/download the repository. To test the source version, run
   `npm run build` first; the downloaded repository already contains a build.
2. Open `chrome://extensions`.
3. Enable Developer mode.
4. Choose **Load unpacked**.
5. Select the repository's `dist/` directory (recommended), or the repository
   root.
6. Open a supported YouTube or media tab.
7. Pin and open the Universal Audio extension popup from the browser toolbar.
8. Select a sound profile and click "Start processing".
9. Adjust bass, clarity, treble, or preamp; optionally enable gentle compression.
10. Close and reopen the popup; verify the profile and processing remain active.
11. Switch tabs and choose "Process this tab with the same preset" to retarget it.
12. Click "Stop processing" and verify playback returns to normal.

## Known limitations

- Capture is limited to supported browser tabs and may not work with DRM.
- This POC has not been validated on real audio hardware.
- It does not provide system-wide Windows or Android processing.

See `docs/milestone-0-testing.md` for the manual acceptance checklist.
