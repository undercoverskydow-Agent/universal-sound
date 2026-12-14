# Milestone 0 testing checklist

Run this checklist in Chrome on a real local browser session. Codespaces cannot
exercise browser tab capture or output routing.

## Acceptance checks

- [ ] The extension loads from `dist/` without manifest errors.
- [ ] Opening the popup identifies the active tab.
- [ ] Start requires one explicit user action.
- [ ] Audio continues playing after capture starts.
- [ ] Frequency and gain changes produce an audible change.
- [ ] Preamp changes do not produce clipping at normal source levels.
- [ ] Bypass restores the unprocessed signal without a long interruption.
- [ ] Disabling bypass resumes processing.
- [ ] Stop restores normal tab playback.
- [ ] Permission and capture failures are displayed in the popup.
- [ ] Closing the popup does not leave stray audio tracks running.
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
