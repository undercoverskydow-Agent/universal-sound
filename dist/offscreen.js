const clamp = (value, min, max) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
const dbToGain = (db) => 10 ** (db / 20);

let audioContext;
let nodes;
let sourceNode;
let capturedStream;
let activeTabId = null;
let activeTabTitle = "";
let activeSettings = null;
let sessionToken = 0;

function createAudioGraph() {
  audioContext = new AudioContext();
  nodes = {
    dry: audioContext.createGain(),
    preamp: audioContext.createGain(),
    bass: audioContext.createBiquadFilter(),
    clarity: audioContext.createBiquadFilter(),
    treble: audioContext.createBiquadFilter(),
    compressor: audioContext.createDynamicsCompressor(),
    limiter: audioContext.createDynamicsCompressor(),
    wet: audioContext.createGain(),
  };

  nodes.bass.type = "lowshelf";
  nodes.bass.frequency.value = 100;
  nodes.clarity.type = "peaking";
  nodes.clarity.frequency.value = 1800;
  nodes.clarity.Q.value = 0.8;
  nodes.treble.type = "highshelf";
  nodes.treble.frequency.value = 7000;
  nodes.compressor.attack.value = 0.01;
  nodes.compressor.release.value = 0.18;
  nodes.limiter.threshold.value = -1;
  nodes.limiter.knee.value = 0;
  nodes.limiter.ratio.value = 20;
  nodes.limiter.attack.value = 0.003;
  nodes.limiter.release.value = 0.15;
  nodes.dry.gain.value = 0;
  nodes.wet.gain.value = 1;

  nodes.dry.connect(audioContext.destination);
  nodes.preamp.connect(nodes.bass);
  nodes.bass.connect(nodes.clarity);
  nodes.clarity.connect(nodes.treble);
  nodes.treble.connect(nodes.compressor);
  nodes.compressor.connect(nodes.limiter);
  nodes.limiter.connect(nodes.wet);
  nodes.wet.connect(audioContext.destination);
}

function applySettings(settings) {
  if (!audioContext || !nodes) {
    activeSettings = settings;
    return;
  }

  const now = audioContext.currentTime;
  const bass = clamp(settings.bass, -9, 9);
  const clarity = clamp(settings.clarity, -9, 9);
  const treble = clamp(settings.treble, -9, 9);
  const preamp = clamp(settings.preamp, -12, 6);
  const compensation = settings.autoHeadroom
    ? -(Math.max(0, bass) + Math.max(0, clarity) + Math.max(0, treble))
    : 0;
  const effectivePreamp = clamp(preamp + compensation, -30, 6);

  nodes.bass.gain.setTargetAtTime(bass, now, 0.025);
  nodes.clarity.gain.setTargetAtTime(clarity, now, 0.025);
  nodes.treble.gain.setTargetAtTime(treble, now, 0.025);
  nodes.preamp.gain.setTargetAtTime(dbToGain(effectivePreamp), now, 0.025);
  nodes.compressor.threshold.setTargetAtTime(
    settings.compressor ? -18 : 0,
    now,
    0.025,
  );
  nodes.compressor.knee.setTargetAtTime(
    settings.compressor ? 8 : 0,
    now,
    0.025,
  );
  nodes.compressor.ratio.setTargetAtTime(
    settings.compressor ? 2.5 : 1,
    now,
    0.025,
  );
  nodes.dry.gain.setTargetAtTime(settings.bypass ? 1 : 0, now, 0.015);
  nodes.wet.gain.setTargetAtTime(settings.bypass ? 0 : 1, now, 0.015);
  activeSettings = settings;
}

function currentStatus() {
  return {
    ok: true,
    active: Boolean(sourceNode && capturedStream?.active),
    tabId: activeTabId,
    tabTitle: activeTabTitle,
    settings: activeSettings,
  };
}

async function startCapture(message) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: "tab",
        chromeMediaSourceId: message.streamId,
      },
    },
    video: false,
  });

  try {
    if (!audioContext) {
      createAudioGraph();
    }
    await audioContext.resume();

    const nextSource = audioContext.createMediaStreamSource(stream);
    nextSource.connect(nodes.dry);
    nextSource.connect(nodes.preamp);
    const oldStream = capturedStream;
    sourceNode?.disconnect();
    sourceNode = nextSource;
    capturedStream = stream;
    activeTabId = message.tabId;
    activeTabTitle = message.tabTitle || "Selected browser tab";
    applySettings(message.settings || activeSettings || {});
    oldStream?.getTracks().forEach((track) => track.stop());

    const token = ++sessionToken;
    stream.getTracks().forEach((track) => {
      track.addEventListener(
        "ended",
        () => {
          if (token !== sessionToken) {
            return;
          }
          void stopCapture().then(() => {
            chrome.runtime.sendMessage({ type: "OFFSCREEN_ENDED" });
          });
        },
        { once: true },
      );
    });

    return currentStatus();
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    if (!capturedStream && audioContext) {
      await audioContext.close();
      audioContext = undefined;
      nodes = undefined;
    }
    throw error;
  }
}

async function stopCapture() {
  sessionToken += 1;
  sourceNode?.disconnect();
  sourceNode = null;
  capturedStream?.getTracks().forEach((track) => track.stop());
  capturedStream = null;
  activeTabId = null;
  activeTabTitle = "";
  activeSettings = null;
  if (audioContext) {
    await audioContext.close();
    audioContext = undefined;
    nodes = undefined;
  }
  return { ok: true, active: false };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (
    typeof message?.type !== "string" ||
    !message.type.startsWith("OFFSCREEN_")
  ) {
    return;
  }

  const run = async () => {
    switch (message.type) {
      case "OFFSCREEN_GET_STATUS":
        return currentStatus();
      case "OFFSCREEN_START":
        return startCapture(message);
      case "OFFSCREEN_UPDATE_SETTINGS":
        applySettings(message.settings || {});
        return currentStatus();
      case "OFFSCREEN_STOP":
        return stopCapture();
      default:
        return { ok: false, error: "Unknown audio processor request." };
    }
  };

  run()
    .then(sendResponse)
    .catch((error) => {
      sendResponse({
        ok: false,
        error:
          error instanceof Error ? error.message : "Audio processing failed.",
      });
    });
  return true;
});
