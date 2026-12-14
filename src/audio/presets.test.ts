import { describe, expect, it } from "vitest";
import {
  BUILT_IN_PRESETS,
  calculateHeadroom,
  calculateLoudnessMakeup,
  clampValue,
  createAudioSettings,
} from "./presets";

describe("audio profiles", () => {
  it("includes a natural default and profiles with protected headroom", () => {
    expect(BUILT_IN_PRESETS.length).toBeGreaterThanOrEqual(15);
    expect(BUILT_IN_PRESETS[0].id).toBe("balanced");
    expect(new Set(BUILT_IN_PRESETS.map((preset) => preset.id)).size).toBe(
      BUILT_IN_PRESETS.length,
    );
    for (const preset of BUILT_IN_PRESETS) {
      expect(preset.autoHeadroom).toBe(true);
      expect(calculateHeadroom(preset)).toBeLessThanOrEqual(0);
    }
  });

  it("compensates positive EQ boosts and leaves cuts uncompensated", () => {
    expect(
      calculateHeadroom({
        bass: 4,
        clarity: 0,
        treble: 2,
        autoHeadroom: true,
      }),
    ).toBe(-6);
    expect(
      calculateHeadroom({
        bass: -3,
        clarity: 0,
        treble: -2,
        autoHeadroom: true,
      }),
    ).toBe(0);
    expect(
      calculateHeadroom({
        bass: 6,
        clarity: 0,
        treble: 2,
        autoHeadroom: false,
      }),
    ).toBe(0);
  });

  it("clamps non-finite and out-of-range values", () => {
    expect(clampValue(20, -12, 12)).toBe(12);
    expect(clampValue(-20, -12, 12)).toBe(-12);
    expect(clampValue(Number.NaN, -12, 12)).toBe(0);
  });

  it("keeps effect modules in profiles and includes their gain in headroom", () => {
    const vocalPreset = BUILT_IN_PRESETS.find(
      (preset) => preset.id === "vocal-clarity",
    );
    if (!vocalPreset) {
      throw new Error("Vocal Clarity built-in preset is missing.");
    }
    const settings = createAudioSettings(vocalPreset, false);
    expect(settings.dspStudio).toBe(true);
    expect(settings.vocalClarityEnabled).toBe(true);
    expect(settings.vocalClarityAmount).toBe(3);
    expect(calculateHeadroom(settings)).toBe(-8);
  });

  it("limits loudness makeup gain to a controlled four-decibel maximum", () => {
    expect(calculateLoudnessMakeup(35, true)).toBeCloseTo(1.4);
    expect(calculateLoudnessMakeup(100, true)).toBe(4);
    expect(calculateLoudnessMakeup(100, false)).toBe(0);
    expect(calculateLoudnessMakeup(150, true)).toBe(4);
  });

  it("labels the car profile as a generic start and reduces cabin boom", () => {
    const carPreset = BUILT_IN_PRESETS.find(
      (preset) => preset.id === "car-cabin",
    );
    if (!carPreset) {
      throw new Error("Car Cabin built-in preset is missing.");
    }
    const settings = createAudioSettings(carPreset, false);
    expect(settings.bassControlEnabled).toBe(true);
    expect(settings.bassControlAmount).toBe(2);
    expect(settings.description).toMatch(/not measured/i);
  });
});
