# Milestone 0 testing checklist

Run this checklist in Chrome on a real local browser session. Codespaces cannot
exercise browser tab capture or output routing.

## Acceptance checks

- [ ] The extension loads from `dist/` without manifest errors.
- [ ] Opening the popup identifies the active tab.
- [ ] Start requires one explicit user action.
- [ ] Audio continues playing after capture starts.
- [ ] Selecting a built-in profile produces its expected tonal change.
- [ ] DSP Studio can be switched on/off without resetting the selected profile.
- [ ] DSP Studio exposes independent Bass Boost, Vocal Clarity, and compression controls.
- [ ] Bass Control reduces low-mid boom without making the signal louder.
- [ ] Perceived-loudness intensity remains capped at +4 dB makeup gain and the limiter stays last.
- [ ] Car Cabin is clearly labeled as generic, not a measured vehicle correction.
- [ ] Saving and reloading a custom preset restores its DSP mode and effect settings.
- [ ] Bass, clarity, and treble changes update processing in real time.
- [ ] Auto headroom reduces preamp gain for positive EQ boosts.
- [ ] The output limiter and optional gentle compressor behave without audible pumping.
- [ ] Bypass restores the unprocessed signal without a long interruption.
- [ ] Disabling bypass resumes processing.
- [ ] Stop restores normal tab playback.
- [ ] Permission and capture failures are displayed in the popup.
- [ ] Closing and reopening the popup leaves the active audio session running.
- [ ] The selected profile and custom profiles survive popup closure and browser restart.
- [ ] Switching to another tab preserves the selected profile and settings.
- [ ] Choosing "Process this tab with the same preset" moves capture without resetting settings.
- [ ] Only the explicit Stop processing action ends a healthy capture session.
- [ ] Chrome tab closure or capture termination is handled safely.

## Recommended measurements

Record the following for at least one 10-minute playback session:

- Browser and version.
- Source URL or source type.
- Approximate capture latency.
- Approximate DSP latency.
- CPU usage.
- Memory usage.
- Audio glitches or dropouts.
- Clipping warnings or audible distortion.
- Result of repeated bypass toggles.

The POC does not pass Milestone 0 until the failures and measurements are
documented for the tested environment.
