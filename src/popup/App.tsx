import { useEffect, useState } from "react";
import {
  BUILT_IN_PRESETS,
  calculateHeadroom,
  calculateLoudnessMakeup,
  clampValue,
  createAudioSettings,
  DEFAULT_SETTINGS,
  type AudioProfile,
  type AudioSettings,
} from "../audio/presets";

interface ProcessorStatus {
  ok: boolean;
  active?: boolean;
  tabId?: number | null;
  tabTitle?: string;
  error?: string;
}

function isProfile(value: unknown): value is AudioProfile {
  if (!value || typeof value !== "object") {
    return false;
  }
  const profile = value as Partial<AudioProfile>;
  return (
    typeof profile.id === "string" &&
    profile.id.trim().length > 0 &&
    typeof profile.name === "string" &&
    profile.name.trim().length > 0 &&
    typeof profile.description === "string" &&
    Number.isFinite(profile.bass) &&
    Number.isFinite(profile.clarity) &&
    Number.isFinite(profile.treble) &&
    Number.isFinite(profile.preamp) &&
    typeof profile.compressor === "boolean" &&
    typeof profile.autoHeadroom === "boolean"
  );
}

function readProfile(value: unknown): AudioProfile | null {
  if (!isProfile(value)) {
    return null;
  }
  const extended = value as Partial<AudioSettings>;
  return {
    ...value,
    id: value.id.slice(0, 100),
    name: value.name.trim().slice(0, 40),
    description: value.description.slice(0, 160),
    bass: clampValue(value.bass, -9, 9),
    clarity: clampValue(value.clarity, -9, 9),
    treble: clampValue(value.treble, -9, 9),
    preamp: clampValue(value.preamp, -12, 6),
    dspStudio: extended.dspStudio === true,
    bassControlEnabled: extended.bassControlEnabled === true,
    bassControlAmount: clampValue(extended.bassControlAmount ?? 2, 0, 6),
    bassBoostEnabled: extended.bassBoostEnabled === true,
    bassBoostAmount: clampValue(extended.bassBoostAmount ?? 3, 0, 6),
    vocalClarityEnabled: extended.vocalClarityEnabled === true,
    vocalClarityAmount: clampValue(extended.vocalClarityAmount ?? 2, 0, 6),
    loudnessEnabled:
      typeof extended.loudnessEnabled === "boolean"
        ? extended.loudnessEnabled
        : true,
    loudnessAmount: clampValue(extended.loudnessAmount ?? 35, 0, 100),
  };
}

function readSettings(value: unknown): AudioSettings {
  const profile = readProfile(value);
  if (!profile) {
    return DEFAULT_SETTINGS;
  }
  const bypass =
    typeof value === "object" &&
    value !== null &&
    "bypass" in value &&
    typeof value.bypass === "boolean"
      ? value.bypass
      : false;
  return createAudioSettings(profile, bypass);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The audio request failed.";
}

export function App() {
  const [settings, setSettings] = useState<AudioSettings>(DEFAULT_SETTINGS);
  const [customPresets, setCustomPresets] = useState<AudioProfile[]>([]);
  const [customName, setCustomName] = useState("");
  const [activeTabId, setActiveTabId] = useState<number | null>(null);
  const [activeTabTitle, setActiveTabTitle] = useState("No tab selected");
  const [sourceTabId, setSourceTabId] = useState<number | null>(null);
  const [sourceTitle, setSourceTitle] = useState("");
  const [processing, setProcessing] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    const handleProcessorMessage = (message: { type?: string }) => {
      if (message.type === "OFFSCREEN_ENDED") {
        setProcessing(false);
        setSourceTabId(null);
        setSourceTitle("");
      }
    };

    chrome.runtime.onMessage.addListener(handleProcessorMessage);

    async function initialize() {
      try {
        const stored = await chrome.storage.local.get([
          "audioSettings",
          "customPresets",
        ]);
        if (!mounted) return;
        setSettings(readSettings(stored.audioSettings));
        if (Array.isArray(stored.customPresets)) {
          const profiles = stored.customPresets
            .map(readProfile)
            .filter((preset): preset is AudioProfile => preset !== null);
          setCustomPresets(profiles);
        }

        const [tab] = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (mounted) {
          setActiveTabId(tab?.id ?? null);
          setActiveTabTitle(tab?.title || tab?.url || "Active browser tab");
        }

        const status = (await chrome.runtime.sendMessage({
          type: "UI_GET_STATUS",
        })) as ProcessorStatus;
        if (mounted) {
          if (!status.ok) {
            throw new Error(
              status.error || "Could not read audio processor status.",
            );
          }
          setProcessing(Boolean(status.active));
          setSourceTabId(status.active ? (status.tabId ?? null) : null);
          setSourceTitle(
            status.active ? status.tabTitle || "Selected browser tab" : "",
          );
        }
      } catch (caught) {
        if (mounted) setError(getErrorMessage(caught));
      } finally {
        if (mounted) setReady(true);
      }
    }

    void initialize();
    return () => {
      mounted = false;
      chrome.runtime.onMessage.removeListener(handleProcessorMessage);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;

    chrome.storage.local
      .set({ audioSettings: settings, customPresets })
      .catch((caught: unknown) =>
        setError(`Could not save settings: ${getErrorMessage(caught)}`),
      );

    chrome.runtime
      .sendMessage({ type: "UI_UPDATE_SETTINGS", settings })
      .then((response: ProcessorStatus) => {
        if (response && !response.ok) {
          setError(response.error || "Could not update audio settings.");
        }
      })
      .catch((caught: unknown) => {
        if (processing)
          setError(
            `Could not update audio settings: ${getErrorMessage(caught)}`,
          );
      });
  }, [settings, customPresets, ready, processing]);

  function updateSetting<Key extends keyof AudioSettings>(
    key: Key,
    value: AudioSettings[Key],
  ) {
    setSettings((current) => {
      const currentIsBuiltIn = BUILT_IN_PRESETS.some(
        (preset) => preset.id === current.id,
      );
      return {
        ...current,
        [key]: value,
        id: currentIsBuiltIn ? "custom" : current.id,
        name: currentIsBuiltIn ? "Custom" : current.name,
        description: currentIsBuiltIn
          ? "Unsaved custom sound profile."
          : current.description,
      };
    });
  }

  function selectPreset(id: string) {
    const preset = [...BUILT_IN_PRESETS, ...customPresets].find(
      (item) => item.id === id,
    );
    if (!preset) return;
    setSettings(createAudioSettings(preset, settings.bypass));
    setError("");
  }

  async function startOrSwitchProcessing() {
    setBusy(true);
    setError("");
    try {
      const response = (await chrome.runtime.sendMessage({
        type: "UI_START_CAPTURE",
        tabId: activeTabId,
        tabTitle: activeTabTitle,
        settings,
      })) as ProcessorStatus;

      if (!response?.ok) {
        throw new Error(
          response?.error || "Audio processing could not be changed.",
        );
      }
      setProcessing(Boolean(response.active));
      setSourceTabId(response.active ? (response.tabId ?? null) : null);
      setSourceTitle(
        response.active ? response.tabTitle || "Selected browser tab" : "",
      );
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function stopProcessing() {
    setBusy(true);
    setError("");
    try {
      const response = (await chrome.runtime.sendMessage({
        type: "UI_STOP",
      })) as ProcessorStatus;
      if (!response?.ok) {
        throw new Error(
          response?.error || "Audio processing could not be stopped.",
        );
      }
      setProcessing(false);
      setSourceTabId(null);
      setSourceTitle("");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function saveCustomPreset() {
    const existing = customPresets.some((preset) => preset.id === settings.id);
    const name = customName.trim() || (existing ? settings.name : "");
    if (!name) {
      setError("Enter a name for your custom preset.");
      return;
    }

    const preset: AudioProfile = {
      id: existing ? settings.id : `custom-${crypto.randomUUID()}`,
      name,
      description: "A sound profile created on this device.",
      bass: settings.bass,
      clarity: settings.clarity,
      treble: settings.treble,
      preamp: settings.preamp,
      compressor: settings.compressor,
      autoHeadroom: settings.autoHeadroom,
      dspStudio: settings.dspStudio,
      bassControlEnabled: settings.bassControlEnabled,
      bassControlAmount: settings.bassControlAmount,
      bassBoostEnabled: settings.bassBoostEnabled,
      bassBoostAmount: settings.bassBoostAmount,
      vocalClarityEnabled: settings.vocalClarityEnabled,
      vocalClarityAmount: settings.vocalClarityAmount,
      loudnessEnabled: settings.loudnessEnabled,
      loudnessAmount: settings.loudnessAmount,
    };
    setCustomPresets((current) => [
      ...current.filter((item) => item.id !== preset.id),
      preset,
    ]);
    setSettings(createAudioSettings(preset, settings.bypass));
    setCustomName("");
    setError("");
  }

  function deleteCustomPreset() {
    const preset = customPresets.find((item) => item.id === settings.id);
    if (!preset) return;
    setCustomPresets((current) =>
      current.filter((item) => item.id !== preset.id),
    );
    setSettings({ ...DEFAULT_SETTINGS, bypass: settings.bypass });
  }

  const isSelectedCustom = customPresets.some(
    (preset) => preset.id === settings.id,
  );
  const headroom = calculateHeadroom(settings);
  const loudnessMakeup = calculateLoudnessMakeup(
    settings.loudnessAmount,
    settings.dspStudio && settings.loudnessEnabled,
  );
  const processingThisTab = processing && sourceTabId === activeTabId;

  return (
    <main className="app">
      <header>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            UA
          </span>
          <div>
            <p className="eyebrow">Universal Audio / Drive</p>
            <h1>Drive Audio</h1>
          </div>
        </div>
        <span className={`status ${processing ? "status-active" : ""}`}>
          {processing ? "Processing" : "Stopped"}
        </span>
      </header>

      <section className="source dashboard-card" aria-label="Audio source">
        <span className={`source-indicator ${processing ? "is-live" : ""}`} />
        <div className="source-details">
          <span>{processing ? "LIVE INPUT" : "CURRENT TAB"}</span>
          <strong title={processing ? sourceTitle : activeTabTitle}>
            {processing ? sourceTitle : activeTabTitle}
          </strong>
        </div>
        <span className="source-protection">
          {processing ? "DSP ACTIVE" : "READY"}
        </span>
      </section>

      {processing && !processingThisTab && (
        <p className="notice">
          Switching tabs keeps your preset. Choose “Process this tab” to move
          audio processing here.
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <section className="preset-picker">
        <div className="section-heading">
          <span>01 / SOUND PROFILE</span>
          <span>LOCAL</span>
        </div>
        <label htmlFor="preset-select">Listening profile</label>
        <select
          id="preset-select"
          value={settings.id}
          disabled={!ready || busy}
          onChange={(event) => selectPreset(event.target.value)}
        >
          {settings.id === "custom" && (
            <option value="custom">Custom (unsaved)</option>
          )}
          <optgroup label="Built-in profiles">
            {BUILT_IN_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </optgroup>
          {customPresets.length > 0 && (
            <optgroup label="My presets">
              {customPresets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <p>{settings.description}</p>
        {settings.id === "car-cabin" && (
          <p className="profile-caveat">
            Generic car starting point; not a measured tune for your vehicle.
          </p>
        )}
      </section>

      <div className="section-heading tone-heading">
        <span>02 / TONE</span>
        <span>HEADROOM {settings.autoHeadroom ? "GUARDED" : "MANUAL"}</span>
      </div>
      <section className="controls" aria-label="Sound controls">
        <label>
          <span>Bass</span>
          <strong>
            {settings.bass > 0 ? "+" : ""}
            {settings.bass} dB
          </strong>
          <input
            type="range"
            min="-9"
            max="9"
            step="0.5"
            value={settings.bass}
            disabled={!ready}
            onChange={(event) =>
              updateSetting("bass", Number(event.target.value))
            }
          />
        </label>

        <label>
          <span>Clarity</span>
          <strong>
            {settings.clarity > 0 ? "+" : ""}
            {settings.clarity} dB
          </strong>
          <input
            type="range"
            min="-9"
            max="9"
            step="0.5"
            value={settings.clarity}
            disabled={!ready}
            onChange={(event) =>
              updateSetting("clarity", Number(event.target.value))
            }
          />
        </label>

        <label>
          <span>Treble</span>
          <strong>
            {settings.treble > 0 ? "+" : ""}
            {settings.treble} dB
          </strong>
          <input
            type="range"
            min="-9"
            max="9"
            step="0.5"
            value={settings.treble}
            disabled={!ready}
            onChange={(event) =>
              updateSetting("treble", Number(event.target.value))
            }
          />
        </label>

        <label>
          <span>Preamp</span>
          <strong>
            {settings.preamp > 0 ? "+" : ""}
            {settings.preamp} dB
          </strong>
          <input
            type="range"
            min="-12"
            max="6"
            step="0.5"
            value={settings.preamp}
            disabled={!ready}
            onChange={(event) =>
              updateSetting("preamp", Number(event.target.value))
            }
          />
        </label>
      </section>

      <section className="dsp-controls" aria-label="Processing protection">
        <label className="toggle">
          <span>
            <strong>Auto headroom</strong>
            <small>
              {headroom < 0
                ? `${headroom} dB compensation`
                : "Ready for EQ boosts"}
            </small>
          </span>
          <input
            type="checkbox"
            checked={settings.autoHeadroom}
            disabled={!ready}
            onChange={(event) =>
              updateSetting("autoHeadroom", event.target.checked)
            }
          />
        </label>
        <label className="toggle">
          <span>
            <strong>Quick bypass</strong>
            <small>Compare with the original sound</small>
          </span>
          <input
            type="checkbox"
            checked={settings.bypass}
            disabled={!ready}
            onChange={(event) => updateSetting("bypass", event.target.checked)}
          />
        </label>
      </section>

      <section className="dsp-studio" aria-label="DSP Studio">
        <label className="toggle dsp-master">
          <span>
            <strong>DSP Studio</strong>
            <small>Toggle additional audio effects</small>
          </span>
          <input
            type="checkbox"
            checked={settings.dspStudio}
            disabled={!ready}
            onChange={(event) =>
              updateSetting("dspStudio", event.target.checked)
            }
          />
        </label>

        {settings.dspStudio && (
          <div className="dsp-menu">
            <p className="dsp-chain">Effect chain · tone → effects → limiter</p>
            <label className="toggle">
              <span>
                <strong>Bass Control</strong>
                <small>Trim low-mid boom for a tighter cabin sound</small>
              </span>
              <input
                type="checkbox"
                checked={settings.bassControlEnabled}
                disabled={!ready}
                onChange={(event) =>
                  updateSetting("bassControlEnabled", event.target.checked)
                }
              />
            </label>
            {settings.bassControlEnabled && (
              <label className="effect-amount">
                <span>Low-mid cut</span>
                <strong>−{settings.bassControlAmount} dB</strong>
                <input
                  type="range"
                  min="0"
                  max="6"
                  step="0.5"
                  value={settings.bassControlAmount}
                  disabled={!ready}
                  onChange={(event) =>
                    updateSetting(
                      "bassControlAmount",
                      Number(event.target.value),
                    )
                  }
                />
              </label>
            )}
            <label className="toggle">
              <span>
                <strong>Bass Boost</strong>
                <small>Low-frequency enhancement</small>
              </span>
              <input
                type="checkbox"
                checked={settings.bassBoostEnabled}
                disabled={!ready}
                onChange={(event) =>
                  updateSetting("bassBoostEnabled", event.target.checked)
                }
              />
            </label>
            {settings.bassBoostEnabled && (
              <label className="effect-amount">
                <span>Boost amount</span>
                <strong>{settings.bassBoostAmount} dB</strong>
                <input
                  type="range"
                  min="0"
                  max="6"
                  step="0.5"
                  value={settings.bassBoostAmount}
                  disabled={!ready}
                  onChange={(event) =>
                    updateSetting("bassBoostAmount", Number(event.target.value))
                  }
                />
              </label>
            )}
            <label className="toggle">
              <span>
                <strong>Vocal Clarity</strong>
                <small>Presence enhancement for voices</small>
              </span>
              <input
                type="checkbox"
                checked={settings.vocalClarityEnabled}
                disabled={!ready}
                onChange={(event) =>
                  updateSetting("vocalClarityEnabled", event.target.checked)
                }
              />
            </label>
            {settings.vocalClarityEnabled && (
              <label className="effect-amount">
                <span>Clarity amount</span>
                <strong>{settings.vocalClarityAmount} dB</strong>
                <input
                  type="range"
                  min="0"
                  max="6"
                  step="0.5"
                  value={settings.vocalClarityAmount}
                  disabled={!ready}
                  onChange={(event) =>
                    updateSetting(
                      "vocalClarityAmount",
                      Number(event.target.value),
                    )
                  }
                />
              </label>
            )}
            <label className="toggle">
              <span>
                <strong>Gentle Compression</strong>
                <small>Smooth loud peaks</small>
              </span>
              <input
                type="checkbox"
                checked={settings.compressor}
                disabled={!ready}
                onChange={(event) =>
                  updateSetting("compressor", event.target.checked)
                }
              />
            </label>
            <label className="toggle">
              <span>
                <strong>Perceived Loudness</strong>
                <small>Controlled dynamics and capped make-up gain</small>
              </span>
              <input
                type="checkbox"
                checked={settings.loudnessEnabled}
                disabled={!ready}
                onChange={(event) =>
                  updateSetting("loudnessEnabled", event.target.checked)
                }
              />
            </label>
            {settings.loudnessEnabled && (
              <label className="effect-amount">
                <span>Intensity</span>
                <strong>
                  {settings.loudnessAmount}% · +{loudnessMakeup.toFixed(1)} dB
                </strong>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={settings.loudnessAmount}
                  disabled={!ready}
                  onChange={(event) =>
                    updateSetting("loudnessAmount", Number(event.target.value))
                  }
                />
              </label>
            )}
            <p className="limiter-note">
              Up to +6 dB makeup; peak limiter targets −2 dBFS. Start with your
              device volume low—the limiter cannot make listening volume safe.
            </p>
          </div>
        )}
      </section>

      <section className="custom-save" aria-label="Save a custom preset">
        <input
          aria-label="Custom preset name"
          type="text"
          maxLength={40}
          placeholder={
            isSelectedCustom ? settings.name : "Name your custom preset"
          }
          value={customName}
          disabled={!ready}
          onChange={(event) => setCustomName(event.target.value)}
        />
        <button
          type="button"
          className="save-button"
          disabled={!ready}
          onClick={saveCustomPreset}
        >
          Save preset
        </button>
        {isSelectedCustom && (
          <button
            type="button"
            className="delete-button"
            onClick={deleteCustomPreset}
          >
            Delete
          </button>
        )}
      </section>

      {processing && !processingThisTab ? (
        <div className="processing-actions">
          <button
            type="button"
            disabled={!ready || busy || activeTabId === null}
            onClick={() => void startOrSwitchProcessing()}
          >
            {busy ? "Applying…" : "Process this tab with the same preset"}
          </button>
          <button
            type="button"
            className="secondary"
            disabled={!ready || busy}
            onClick={() => void stopProcessing()}
          >
            Stop processing
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={!ready || busy || activeTabId === null}
          onClick={() =>
            void (processing ? stopProcessing() : startOrSwitchProcessing())
          }
        >
          {busy
            ? "Applying…"
            : processing
              ? "Stop processing"
              : "Start processing"}
        </button>
      )}
      <p className="persistence-note">
        Your sound profile is saved on this device and stays active until you
        stop processing.
      </p>
    </main>
  );
}
