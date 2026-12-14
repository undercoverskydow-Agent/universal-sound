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
}

export type AudioSettings = AudioProfile & {
  bypass: boolean;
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
  },
];

export function calculateHeadroom(
  settings: Pick<AudioSettings, "bass" | "clarity" | "treble" | "autoHeadroom">,
): number {
  if (!settings.autoHeadroom) {
    return 0;
  }

  const boost =
    Math.max(0, settings.bass) +
    Math.max(0, settings.clarity) +
    Math.max(0, settings.treble);
  return boost > 0 ? -boost : 0;
}

export function clampValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
}
