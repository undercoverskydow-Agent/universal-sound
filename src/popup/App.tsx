import { useEffect, useRef, useState } from "react";
import { UniversalAudioEngine } from "../audio/audioEngine";
import { captureActiveTab, type CaptureSession } from "../audio/tabCapture";

export function App() {
  const engineRef = useRef<UniversalAudioEngine | null>(null);
  const captureRef = useRef<CaptureSession | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [sourceTitle, setSourceTitle] = useState("No tab selected");
  const [error, setError] = useState("");
  const [frequency, setFrequency] = useState(1000);
  const [gain, setGain] = useState(0);
  const [preamp, setPreamp] = useState(0);
  const [bypass, setBypass] = useState(false);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      setSourceTitle(tab?.title || tab?.url || "Active tab");
    });

    return () => {
      captureRef.current?.stop();
      void engineRef.current?.close();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setOptions({ frequency, gain, preamp, bypass });
  }, [frequency, gain, preamp, bypass]);

  async function start() {
    setError("");

    try {
      const capture = await captureActiveTab();
      const engine = engineRef.current ?? new UniversalAudioEngine();
      engineRef.current = engine;
      await engine.resume();
      engine.connectStream(capture.stream);
      engine.setOptions({ frequency, gain, preamp, bypass });
      capture.onEnded(() => {
        engine.disconnect();
        captureRef.current = null;
        setCapturing(false);
      });
      captureRef.current = capture;
      setCapturing(true);
    } catch (caught) {
      setCapturing(false);
      setError(caught instanceof Error ? caught.message : "Capture failed.");
    }
  }

  function stop() {
    captureRef.current?.stop();
    captureRef.current = null;
    engineRef.current?.disconnect();
    setCapturing(false);
  }

  return (
    <main className="app">
      <header>
        <div>
          <p className="eyebrow">Universal Audio</p>
          <h1>Tab Equalizer</h1>
        </div>
        <span className={`status ${capturing ? "status-active" : ""}`}>
          {capturing ? "Processing" : "Stopped"}
        </span>
      </header>

      <section className="source" aria-label="Current audio source">
        <span>Source</span>
        <strong title={sourceTitle}>{sourceTitle}</strong>
      </section>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="controls">
        <label>
          <span>Frequency</span>
          <strong>{frequency} Hz</strong>
          <input
            type="range"
            min="20"
            max="20000"
            step="10"
            value={frequency}
            onChange={(event) => setFrequency(Number(event.target.value))}
          />
        </label>

        <label>
          <span>Gain</span>
          <strong>{gain > 0 ? "+" : ""}{gain} dB</strong>
          <input
            type="range"
            min="-12"
            max="12"
            step="0.5"
            value={gain}
            onChange={(event) => setGain(Number(event.target.value))}
          />
        </label>

        <label>
          <span>Preamp</span>
          <strong>{preamp > 0 ? "+" : ""}{preamp} dB</strong>
          <input
            type="range"
            min="-12"
            max="12"
            step="0.5"
            value={preamp}
            onChange={(event) => setPreamp(Number(event.target.value))}
          />
        </label>

        <label className="toggle">
          <span>Quick bypass</span>
          <input
            type="checkbox"
            checked={bypass}
            onChange={(event) => setBypass(event.target.checked)}
          />
        </label>
      </section>

      {!capturing ? (
        <button type="button" onClick={() => void start()}>
          Start processing
        </button>
      ) : (
        <button type="button" className="secondary" onClick={stop}>
          Stop processing
        </button>
      )}
    </main>
  );
}
