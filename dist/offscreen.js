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

function makeDistortionCurve(amount) {
  const samples = 2048;
  const curve = new Float32Array(samples);
  const drive = Math.max(1, amount);
  for (let index = 0; index < samples; index += 1) {
    const x = (index * 2) / (samples - 1) - 1;
    curve[index] = ((3 + drive) * x * 20 * 0.01) /
      (1 + drive * Math.abs(x * 20 * 0.01));
  }
  return curve;
}

function createImpulseResponse(context, decaySeconds, roomSize) {
  const length = Math.floor(context.sampleRate * decaySeconds);
  const impulse = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    for (let index = 0; index < length; index += 1) {
      const envelope = (1 - index / length) ** (2.2 - roomSize * 0.03);
      data[index] = (Math.random() * 2 - 1) * envelope * 0.28;
    }
  }
  return impulse;
}

function createAudioGraph() {
  audioContext = new AudioContext();
  nodes = {
    dry: audioContext.createGain(),
    preamp: audioContext.createGain(),
    bass: audioContext.createBiquadFilter(),
    clarity: audioContext.createBiquadFilter(),
    treble: audioContext.createBiquadFilter(),
    bassControl: audioContext.createBiquadFilter(),
    bassBoost: audioContext.createBiquadFilter(),
    vocalClarity: audioContext.createBiquadFilter(),
    deepBass: audioContext.createBiquadFilter(),
    subHighPass: audioContext.createBiquadFilter(),
    subLowPass: audioContext.createBiquadFilter(),
    subGain: audioContext.createGain(),
    punch: audioContext.createBiquadFilter(),
    bassPresence: audioContext.createBiquadFilter(),
    compressor: audioContext.createDynamicsCompressor(),
    loudnessCompressor: audioContext.createDynamicsCompressor(),
    loudnessGain: audioContext.createGain(),
    cabinLow: audioContext.createBiquadFilter(),
    cabinDelay: audioContext.createDelay(0.1),
    cabinWet: audioContext.createGain(),
    echoDry: audioContext.createGain(),
    echoLeft: audioContext.createDelay(0.5),
    echoRight: audioContext.createDelay(0.5),
    echoLeftGain: audioContext.createGain(),
    echoRightGain: audioContext.createGain(),
    echoFeedbackLeft: audioContext.createGain(),
    echoFeedbackRight: audioContext.createGain(),
    reverb: audioContext.createConvolver(),
    reverbGain: audioContext.createGain(),
    crossfeedLeft: audioContext.createGain(),
    crossfeedRight: audioContext.createGain(),
    widthLeft: audioContext.createGain(),
    widthRight: audioContext.createGain(),
    exciterHighPass: audioContext.createBiquadFilter(),
    exciterShaper: audioContext.createWaveShaper(),
    exciterGain: audioContext.createGain(),
    exciterMix: audioContext.createGain(),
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
  nodes.bassControl.type = "peaking";
  nodes.bassControl.frequency.value = 180;
  nodes.bassControl.Q.value = 0.9;
  nodes.bassBoost.type = "lowshelf";
  nodes.bassBoost.frequency.value = 65;
  nodes.vocalClarity.type = "peaking";
  nodes.vocalClarity.frequency.value = 3200;
  nodes.vocalClarity.Q.value = 0.9;
  nodes.deepBass.type = "lowshelf";
  nodes.deepBass.frequency.value = 55;
  nodes.deepBass.Q.value = 0.7;
  nodes.subHighPass.type = "highpass";
  nodes.subHighPass.frequency.value = 28;
  nodes.subHighPass.Q.value = 0.707;
  nodes.subLowPass.type = "lowpass";
  nodes.subLowPass.frequency.value = 80;
  nodes.subLowPass.Q.value = 0.707;
  nodes.punch.type = "peaking";
  nodes.punch.frequency.value = 80;
  nodes.punch.Q.value = 1.1;
  nodes.bassPresence.type = "lowshelf";
  nodes.bassPresence.frequency.value = 120;
  nodes.cabinLow.type = "peaking";
  nodes.cabinLow.frequency.value = 220;
  nodes.cabinLow.Q.value = 0.8;
  nodes.exciterHighPass.type = "highpass";
  nodes.exciterHighPass.frequency.value = 2800;
  nodes.exciterHighPass.Q.value = 0.707;
  nodes.exciterMix.gain.value = 0;
  nodes.crossfeedLeft.gain.value = 0;
  nodes.crossfeedRight.gain.value = 0;
  nodes.widthLeft.gain.value = 1;
  nodes.widthRight.gain.value = 1;
  nodes.compressor.attack.value = 0.01;
  nodes.compressor.release.value = 0.18;
  nodes.loudnessCompressor.attack.value = 0.008;
  nodes.loudnessCompressor.release.value = 0.18;
  nodes.limiter.threshold.value = -2;
  nodes.limiter.knee.value = 0;
  nodes.limiter.ratio.value = 20;
  nodes.limiter.attack.value = 0.003;
  nodes.limiter.release.value = 0.15;
  nodes.dry.gain.value = 0;
  nodes.wet.gain.value = 1;

  nodes.exciterShaper.curve = makeDistortionCurve(12);
  nodes.exciterShaper.oversample = "2x";
  nodes.reverb.buffer = createImpulseResponse(audioContext, 1.1, 2.2);

  nodes.dry.connect(audioContext.destination);
  nodes.preamp.connect(nodes.bass);
  nodes.bass.connect(nodes.clarity);
  nodes.clarity.connect(nodes.treble);
  nodes.treble.connect(nodes.bassControl);
  nodes.bassControl.connect(nodes.bassBoost);
  nodes.bassBoost.connect(nodes.vocalClarity);
  nodes.vocalClarity.connect(nodes.deepBass);
  nodes.deepBass.connect(nodes.punch);
  nodes.punch.connect(nodes.bassPresence);
  nodes.bassPresence.connect(nodes.compressor);
  nodes.compressor.connect(nodes.loudnessCompressor);
  nodes.loudnessCompressor.connect(nodes.loudnessGain);
  nodes.loudnessGain.connect(nodes.subLowPass);
  nodes.subLowPass.connect(nodes.subGain);
  nodes.subGain.connect(nodes.exciterMix);
  nodes.loudnessGain.connect(nodes.cabinLow);
  nodes.cabinLow.connect(nodes.cabinDelay);
  nodes.cabinDelay.connect(nodes.cabinWet);
  nodes.cabinWet.connect(nodes.echoDry);
  nodes.loudnessGain.connect(nodes.echoDry);
  nodes.echoDry.connect(nodes.echoLeft);
  nodes.echoDry.connect(nodes.echoRight);
  nodes.echoLeft.connect(nodes.echoLeftGain);
  nodes.echoRight.connect(nodes.echoRightGain);
  nodes.echoLeft.connect(nodes.echoFeedbackLeft);
  nodes.echoFeedbackLeft.connect(nodes.echoRight);
  nodes.echoRight.connect(nodes.echoFeedbackRight);
  nodes.echoFeedbackRight.connect(nodes.echoLeft);
  nodes.echoLeftGain.connect(nodes.reverb);
  nodes.echoRightGain.connect(nodes.reverb);
  nodes.echoDry.connect(nodes.reverb);
  nodes.reverb.connect(nodes.reverbGain);
  nodes.reverbGain.connect(nodes.exciterMix);
  nodes.echoLeftGain.connect(nodes.exciterMix);
  nodes.echoRightGain.connect(nodes.exciterMix);
  nodes.loudnessGain.connect(nodes.exciterHighPass);
  nodes.exciterHighPass.connect(nodes.exciterShaper);
  nodes.exciterShaper.connect(nodes.exciterGain);
  nodes.exciterGain.connect(nodes.exciterMix);
  nodes.exciterMix.connect(nodes.widthLeft);
  nodes.exciterMix.connect(nodes.widthRight);
  nodes.widthLeft.connect(nodes.limiter);
  nodes.widthRight.connect(nodes.limiter);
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
  const dspStudio = settings.dspStudio === true;
  const bassControl =
    dspStudio && settings.bassControlEnabled
      ? -clamp(settings.bassControlAmount, 0, 6)
      : 0;
  const bassBoost =
    dspStudio && settings.bassBoostEnabled
      ? clamp(settings.bassBoostAmount, 0, 6)
      : 0;
  const vocalClarity =
    dspStudio && settings.vocalClarityEnabled
      ? clamp(settings.vocalClarityAmount, 0, 6)
      : 0;
  const boost =
    Math.max(0, bass) +
    Math.max(0, clarity) +
    Math.max(0, treble) +
    bassBoost +
    vocalClarity;
  const compensation = settings.autoHeadroom ? -boost : 0;
  const effectivePreamp = clamp(preamp + compensation, -30, 6);
  const compressorEnabled = dspStudio && settings.compressor;
  const loudnessEnabled = dspStudio && settings.loudnessEnabled;
  const loudnessAmount = clamp(settings.loudnessAmount, 0, 100);
  const loudnessMakeup = loudnessEnabled ? loudnessAmount * 0.06 : 0;
  const loudnessThreshold = -14 - loudnessAmount * 0.1;
  const loudnessRatio = 2 + loudnessAmount * 0.035;
  const car = settings.carDsp;
  const carEnabled = car?.enabled === true;

  const deepBass = carEnabled && car.bass.enabled
    ? clamp(car.bass.intensity * 0.055, 0, 6)
    : 0;
  const subLevel = carEnabled && car.subwoofer.enabled
    ? dbToGain(clamp(car.subwoofer.level * 0.12 - 6, -12, 6))
    : 0;
  const subCrossover = carEnabled && car.subwoofer.enabled
    ? clamp(car.subwoofer.crossover, 40, 160)
    : 80;
  const punchAmount = carEnabled && car.bass.enabled
    ? clamp(car.bass.punch * 0.045, 0, 4.5)
    : 0;
  const cabinEnabled = carEnabled && car.cabin.enabled;
  const echoEnabled = carEnabled && car.echo.enabled;
  const reverbEnabled = carEnabled && car.reverb.enabled;
  const widthAmount = carEnabled && car.soundstage.enabled
    ? clamp(car.soundstage.width, 0, 100) / 100
    : 0.55;
  const crossfeedAmount = carEnabled && car.soundstage.enabled
    ? clamp(car.soundstage.crossfeed, 0, 40) / 100
    : 0;
  const dynamicsEnabled = carEnabled && car.dynamics.enabled;
  const exciterEnabled = carEnabled && car.exciter.enabled;

  nodes.bass.gain.setTargetAtTime(bass, now, 0.025);
  nodes.clarity.gain.setTargetAtTime(clarity, now, 0.025);
  nodes.treble.gain.setTargetAtTime(treble, now, 0.025);
  nodes.bassControl.gain.setTargetAtTime(bassControl, now, 0.025);
  nodes.bassBoost.gain.setTargetAtTime(bassBoost, now, 0.025);
  nodes.vocalClarity.gain.setTargetAtTime(vocalClarity, now, 0.025);
  nodes.preamp.gain.setTargetAtTime(dbToGain(effectivePreamp), now, 0.025);
  nodes.compressor.threshold.setTargetAtTime(
    compressorEnabled ? -18 : 0,
    now,
    0.025,
  );
  nodes.compressor.knee.setTargetAtTime(compressorEnabled ? 8 : 0, now, 0.025);
  nodes.compressor.ratio.setTargetAtTime(
    compressorEnabled ? 2.5 : 1,
    now,
    0.025,
  );
  nodes.loudnessCompressor.threshold.setTargetAtTime(
    loudnessEnabled ? loudnessThreshold : 0,
    now,
    0.025,
  );
  nodes.loudnessCompressor.knee.setTargetAtTime(
    loudnessEnabled ? 8 : 0,
    now,
    0.025,
  );
  nodes.loudnessCompressor.ratio.setTargetAtTime(
    loudnessEnabled ? loudnessRatio : 1,
    now,
    0.025,
  );
  nodes.loudnessGain.gain.setTargetAtTime(dbToGain(loudnessMakeup), now, 0.025);
  nodes.deepBass.gain.setTargetAtTime(deepBass, now, 0.025);
  nodes.deepBass.frequency.setTargetAtTime(
    carEnabled ? clamp(car.bass.targetFrequency, 35, 120) : 55,
    now,
    0.025,
  );
  nodes.punch.gain.setTargetAtTime(punchAmount, now, 0.025);
  nodes.subLowPass.frequency.setTargetAtTime(subCrossover, now, 0.025);
  nodes.subGain.gain.setTargetAtTime(subLevel, now, 0.025);
  nodes.cabinLow.gain.setTargetAtTime(
    cabinEnabled ? clamp(car.cabin.resonance * 0.05 - 1, -3, 2) : 0,
    now,
    0.025,
  );
  nodes.cabinDelay.delayTime.setTargetAtTime(
    cabinEnabled ? clamp(car.cabin.delay, 5, 50) / 1000 : 0.018,
    now,
    0.025,
  );
  nodes.cabinWet.gain.setTargetAtTime(
    cabinEnabled ? clamp(car.cabin.reflections, 0, 100) / 500 : 0,
    now,
    0.025,
  );
  nodes.echoLeft.delayTime.setTargetAtTime(
    echoEnabled ? clamp(car.echo.delay, 30, 500) / 1000 : 0.09,
    now,
    0.025,
  );
  nodes.echoRight.delayTime.setTargetAtTime(
    echoEnabled
      ? clamp(car.echo.delay * (1 + car.echo.stereo / 100), 30, 500) / 1000
      : 0.12,
    now,
    0.025,
  );
  nodes.echoLeftGain.gain.setTargetAtTime(
    echoEnabled ? clamp(car.echo.intensity, 0, 60) / 100 : 0,
    now,
    0.025,
  );
  nodes.echoRightGain.gain.setTargetAtTime(
    echoEnabled ? clamp(car.echo.intensity, 0, 60) / 100 : 0,
    now,
    0.025,
  );
  nodes.echoFeedbackLeft.gain.setTargetAtTime(
    echoEnabled ? clamp(car.echo.feedback, 0, 55) / 100 : 0,
    now,
    0.025,
  );
  nodes.echoFeedbackRight.gain.setTargetAtTime(
    echoEnabled ? clamp(car.echo.feedback, 0, 55) / 100 : 0,
    now,
    0.025,
  );
  nodes.reverbGain.gain.setTargetAtTime(
    reverbEnabled
      ? clamp(car.reverb.roomSize * 0.004, 0, 0.35)
      : 0,
    now,
    0.025,
  );
  nodes.widthLeft.gain.setTargetAtTime(
    0.5 + widthAmount * 0.5 - crossfeedAmount * 0.25,
    now,
    0.025,
  );
  nodes.widthRight.gain.setTargetAtTime(
    0.5 + widthAmount * 0.5 - crossfeedAmount * 0.25,
    now,
    0.025,
  );
  nodes.crossfeedLeft.gain.setTargetAtTime(crossfeedAmount, now, 0.025);
  nodes.crossfeedRight.gain.setTargetAtTime(crossfeedAmount, now, 0.025);
  nodes.exciterHighPass.frequency.setTargetAtTime(
    exciterEnabled ? clamp(car.exciter.frequency, 1200, 6000) : 2800,
    now,
    0.025,
  );
  nodes.exciterGain.gain.setTargetAtTime(
    exciterEnabled ? clamp(car.exciter.intensity, 0, 100) / 250 : 0,
    now,
    0.025,
  );
  nodes.exciterMix.gain.setTargetAtTime(exciterEnabled ? 1 : 0.85, now, 0.025);
  nodes.compressor.threshold.setTargetAtTime(
    dynamicsEnabled ? clamp(car.dynamics.threshold, -40, -6) : compressorEnabled ? -18 : 0,
    now,
    0.025,
  );
  nodes.compressor.ratio.setTargetAtTime(
    dynamicsEnabled ? clamp(car.dynamics.ratio, 1, 8) : compressorEnabled ? 2.5 : 1,
    now,
    0.025,
  );
  nodes.compressor.attack.setTargetAtTime(
    dynamicsEnabled ? clamp(car.dynamics.attack, 5, 100) / 1000 : 0.01,
    now,
    0.025,
  );
  nodes.compressor.release.setTargetAtTime(
    dynamicsEnabled ? clamp(car.dynamics.release, 50, 500) / 1000 : 0.18,
    now,
    0.025,
  );
  nodes.limiter.threshold.setTargetAtTime(
    carEnabled && car.limiter.enabled
      ? clamp(car.limiter.threshold, -12, 0)
      : -2,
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
