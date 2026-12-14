export interface AudioProfile {
  id: string;
  name: string;
  description: string;
  bass: number;
  clarity: number;
  treble: number;
  preamp: number;
  compressor: boolean;
  autoHeadroom: boolean;
  dspStudio?: boolean;
  bassControlEnabled?: boolean;
  bassControlAmount?: number;
  bassBoostEnabled?: boolean;
  bassBoostAmount?: number;
  vocalClarityEnabled?: boolean;
  vocalClarityAmount?: number;
  loudnessEnabled?: boolean;
  loudnessAmount?: number;
  carDsp?: CarDspSettings;
}

export interface CarDspSettings {
  enabled: boolean;
  bass: {
    enabled: boolean;
    intensity: number;
    subBass: number;
    targetFrequency: number;
    warmth: number;
    punch: number;
  };
  subwoofer: {
    enabled: boolean;
    level: number;
    crossover: number;
    bassExtension: number;
    punch: number;
  };
  cabin: {
    enabled: boolean;
    environment: "compact" | "sports" | "luxury" | "suv" | "concert" | "custom";
    reflections: number;
    reverb: number;
    delay: number;
    width: number;
    resonance: number;
  };
  echo: {
    enabled: boolean;
    intensity: number;
    delay: number;
    feedback: number;
    stereo: number;
  };
  reverb: {
    enabled: boolean;
    roomSize: number;
    decay: number;
    damping: number;
    earlyReflections: number;
  };
  soundstage: {
    enabled: boolean;
    width: number;
    depth: number;
    center: number;
    balance: number;
    crossfeed: number;
  };
  crossover: {
    enabled: boolean;
    lowPass: number;
    highPass: number;
    lowPassSlope: 12 | 18 | 24 | 36 | 48;
  };
  dynamics: {
    enabled: boolean;
    threshold: number;
    ratio: number;
    attack: number;
    release: number;
  };
  exciter: {
    enabled: boolean;
    intensity: number;
    frequency: number;
  };
  limiter: {
    enabled: boolean;
    threshold: number;
    ceiling: number;
  };
}

export interface AudioSettings extends AudioProfile {
  dspStudio: boolean;
  bassControlEnabled: boolean;
  bassControlAmount: number;
  bassBoostEnabled: boolean;
  bassBoostAmount: number;
  vocalClarityEnabled: boolean;
  vocalClarityAmount: number;
  loudnessEnabled: boolean;
  loudnessAmount: number;
  carDsp: CarDspSettings;
  bypass: boolean;
}

export const DEFAULT_CAR_DSP: CarDspSettings = {
  enabled: false,
  bass: {
    enabled: true,
    intensity: 35,
    subBass: 25,
    targetFrequency: 55,
    warmth: 25,
    punch: 35,
  },
  subwoofer: {
    enabled: false,
    level: 20,
    crossover: 80,
    bassExtension: 25,
    punch: 30,
  },
  cabin: {
    enabled: true,
    environment: "luxury",
    reflections: 25,
    reverb: 15,
    delay: 18,
    width: 45,
    resonance: 20,
  },
  echo: {
    enabled: false,
    intensity: 10,
    delay: 90,
    feedback: 15,
    stereo: 35,
  },
  reverb: {
    enabled: false,
    roomSize: 20,
    decay: 25,
    damping: 60,
    earlyReflections: 20,
  },
  soundstage: {
    enabled: true,
    width: 55,
    depth: 35,
    center: 50,
    balance: 0,
    crossfeed: 10,
  },
  crossover: {
    enabled: false,
    lowPass: 180,
    highPass: 35,
    lowPassSlope: 24,
  },
  dynamics: {
    enabled: false,
    threshold: -18,
    ratio: 2,
    attack: 20,
    release: 180,
  },
  exciter: {
    enabled: false,
    intensity: 15,
    frequency: 2800,
  },
  limiter: {
    enabled: true,
    threshold: -2,
    ceiling: -1,
  },
};

export const DEFAULT_SETTINGS: AudioSettings = {
  id: "balanced",
  name: "Balanced",
  description: "A clear, natural starting point for everyday listening.",
  bass: 1,
  clarity: 0,
  treble: 1,
  preamp: 0,
  compressor: false,
  autoHeadroom: true,
  dspStudio: true,
  bassControlEnabled: false,
  bassControlAmount: 2,
  bassBoostEnabled: false,
  bassBoostAmount: 3,
  vocalClarityEnabled: false,
  vocalClarityAmount: 2,
  loudnessEnabled: true,
  loudnessAmount: 35,
  carDsp: DEFAULT_CAR_DSP,
  bypass: false,
};

export const BUILT_IN_PRESETS: AudioProfile[] = [
  DEFAULT_SETTINGS,
  {
    id: "warm-bass",
    name: "Warm Bass",
    description: "Fuller low end with smooth, controlled highs.",
    bass: 4,
    clarity: 0,
    treble: -1,
    preamp: 0,
    compressor: false,
    autoHeadroom: true,
    dspStudio: true,
    bassBoostEnabled: true,
    bassBoostAmount: 2,
  },
  {
    id: "deep-bass",
    name: "Deep Bass",
    description: "More low-frequency impact while keeping headroom protected.",
    bass: 6,
    clarity: 0,
    treble: 1,
    preamp: 0,
    compressor: true,
    autoHeadroom: true,
    dspStudio: true,
    bassBoostEnabled: true,
    bassBoostAmount: 4,
  },
  {
    id: "vocal-clarity",
    name: "Vocal Clarity",
    description: "Brings voices forward without an aggressive treble boost.",
    bass: 0,
    clarity: 3,
    treble: 2,
    preamp: 0,
    compressor: false,
    autoHeadroom: true,
    dspStudio: true,
    bassControlEnabled: true,
    bassControlAmount: 2,
    vocalClarityEnabled: true,
    vocalClarityAmount: 3,
  },
  {
    id: "electronic",
    name: "Electronic",
    description: "Punchy bass and crisp detail for electronic music.",
    bass: 4,
    clarity: 1,
    treble: 2,
    preamp: 0,
    compressor: true,
    autoHeadroom: true,
    dspStudio: true,
    bassBoostEnabled: true,
    bassBoostAmount: 3,
  },
  {
    id: "rock",
    name: "Rock",
    description: "Weight and presence for guitars, drums, and live mixes.",
    bass: 3,
    clarity: 2,
    treble: 2,
    preamp: 0,
    compressor: true,
    autoHeadroom: true,
    dspStudio: true,
    bassBoostEnabled: true,
    bassBoostAmount: 2,
  },
  {
    id: "night",
    name: "Night Listening",
    description: "Gentler dynamics and softer highs for quieter listening.",
    bass: 2,
    clarity: 1,
    treble: -2,
    preamp: 0,
    compressor: true,
    autoHeadroom: true,
    dspStudio: true,
  },
  {
    id: "studio",
    name: "Studio Reference",
    description: "Flat EQ with dynamics processing disabled.",
    bass: 0,
    clarity: 0,
    treble: 0,
    preamp: 0,
    compressor: false,
    autoHeadroom: true,
    dspStudio: false,
    bassControlEnabled: false,
    loudnessEnabled: false,
  },
  {
    id: "hip-hop",
    name: "Hip-Hop",
    description: "Deep low end and vocal presence for hip-hop mixes.",
    bass: 5,
    clarity: 1,
    treble: 1,
    preamp: 0,
    compressor: true,
    autoHeadroom: true,
    dspStudio: true,
    bassBoostEnabled: true,
    bassBoostAmount: 4,
  },
  {
    id: "pop",
    name: "Pop",
    description: "Balanced punch and sparkle for modern pop production.",
    bass: 2,
    clarity: 1,
    treble: 2,
    preamp: 0,
    compressor: false,
    autoHeadroom: true,
  },
  {
    id: "jazz",
    name: "Jazz",
    description: "Natural warmth and detail for acoustic instruments.",
    bass: 1,
    clarity: 2,
    treble: 1,
    preamp: 0,
    compressor: false,
    autoHeadroom: true,
  },
  {
    id: "classical",
    name: "Classical",
    description: "Open, restrained tuning that preserves orchestral dynamics.",
    bass: 0,
    clarity: 1,
    treble: 2,
    preamp: 0,
    compressor: false,
    autoHeadroom: true,
  },
  {
    id: "acoustic",
    name: "Acoustic",
    description: "Gentle presence for strings and unplugged performances.",
    bass: 0,
    clarity: 2,
    treble: 1,
    preamp: 0,
    compressor: false,
    autoHeadroom: true,
  },
  {
    id: "cinematic",
    name: "Cinematic",
    description: "Fuller low end and clear detail for film and video sound.",
    bass: 4,
    clarity: 1,
    treble: 1,
    preamp: 0,
    compressor: true,
    autoHeadroom: true,
    dspStudio: true,
  },
  {
    id: "gaming",
    name: "Gaming Dialogue",
    description: "Adds voice presence while keeping effects controlled.",
    bass: 0,
    clarity: 3,
    treble: 1,
    preamp: 0,
    compressor: true,
    autoHeadroom: true,
    dspStudio: true,
    bassControlEnabled: true,
    bassControlAmount: 2,
    vocalClarityEnabled: true,
    vocalClarityAmount: 2,
  },
  {
    id: "party",
    name: "Party",
    description: "Energetic bass and crisp highs for lively playlists.",
    bass: 5,
    clarity: 1,
    treble: 2,
    preamp: 0,
    compressor: true,
    autoHeadroom: true,
    dspStudio: true,
    bassBoostEnabled: true,
    bassBoostAmount: 3,
  },
  {
    id: "car-cabin",
    name: "Car Cabin",
    description:
      "Generic car-listening starting profile; not measured for a specific vehicle.",
    bass: 1,
    clarity: 2,
    treble: 2,
    preamp: 0,
    compressor: true,
    autoHeadroom: true,
    dspStudio: true,
    bassControlEnabled: true,
    bassControlAmount: 2,
    vocalClarityEnabled: true,
    vocalClarityAmount: 1.5,
    loudnessEnabled: true,
    loudnessAmount: 40,
  },
];

export function createAudioSettings(
  profile: AudioProfile,
  bypass: boolean,
): AudioSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...profile,
    dspStudio: profile.dspStudio ?? false,
    bassControlEnabled: profile.bassControlEnabled ?? false,
    bassControlAmount: clampValue(profile.bassControlAmount ?? 2, 0, 6),
    bassBoostEnabled: profile.bassBoostEnabled ?? false,
    bassBoostAmount: clampValue(profile.bassBoostAmount ?? 3, 0, 6),
    vocalClarityEnabled: profile.vocalClarityEnabled ?? false,
    vocalClarityAmount: clampValue(profile.vocalClarityAmount ?? 2, 0, 6),
    loudnessEnabled:
      profile.loudnessEnabled ?? DEFAULT_SETTINGS.loudnessEnabled,
    loudnessAmount: clampValue(
      profile.loudnessAmount ?? DEFAULT_SETTINGS.loudnessAmount,
      0,
      100,
    ),
    carDsp: mergeCarDsp(profile.carDsp),
    bypass,
  };
}

export function mergeCarDsp(value?: Partial<CarDspSettings>): CarDspSettings {
  if (!value) return structuredClone(DEFAULT_CAR_DSP);
  return {
    ...DEFAULT_CAR_DSP,
    ...value,
    bass: { ...DEFAULT_CAR_DSP.bass, ...value.bass },
    subwoofer: { ...DEFAULT_CAR_DSP.subwoofer, ...value.subwoofer },
    cabin: { ...DEFAULT_CAR_DSP.cabin, ...value.cabin },
    echo: { ...DEFAULT_CAR_DSP.echo, ...value.echo },
    reverb: { ...DEFAULT_CAR_DSP.reverb, ...value.reverb },
    soundstage: { ...DEFAULT_CAR_DSP.soundstage, ...value.soundstage },
    crossover: { ...DEFAULT_CAR_DSP.crossover, ...value.crossover },
    dynamics: { ...DEFAULT_CAR_DSP.dynamics, ...value.dynamics },
    exciter: { ...DEFAULT_CAR_DSP.exciter, ...value.exciter },
    limiter: { ...DEFAULT_CAR_DSP.limiter, ...value.limiter },
  };
}

export function calculateLoudnessMakeup(
  amount: number,
  enabled: boolean,
): number {
  return enabled ? clampValue(amount, 0, 100) * 0.06 : 0;
}

export function calculateHeadroom(
  settings: Pick<AudioProfile, "bass" | "clarity" | "treble" | "autoHeadroom"> &
    Partial<
      Pick<
        AudioSettings,
        | "dspStudio"
        | "bassBoostEnabled"
        | "bassBoostAmount"
        | "vocalClarityEnabled"
        | "vocalClarityAmount"
      >
    >,
): number {
  if (!settings.autoHeadroom) {
    return 0;
  }

  const boost =
    Math.max(0, settings.bass) +
    Math.max(0, settings.clarity) +
    Math.max(0, settings.treble);
  const dspBoost = settings.dspStudio
    ? (settings.bassBoostEnabled ? (settings.bassBoostAmount ?? 0) : 0) +
      (settings.vocalClarityEnabled ? (settings.vocalClarityAmount ?? 0) : 0)
    : 0;
  const totalBoost = boost + dspBoost;
  return totalBoost > 0 ? -totalBoost : 0;
}

export function clampValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
}
