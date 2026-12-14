import { describe, expect, it } from "vitest";
import { clamp, dbToGain } from "./audioEngine";

describe("audio engine utilities", () => {
  it("clamps unsafe gain and frequency values", () => {
    expect(clamp(-20, -12, 12)).toBe(-12);
    expect(clamp(30, -12, 12)).toBe(12);
  });

  it("converts decibels to linear gain", () => {
    expect(dbToGain(0)).toBeCloseTo(1);
    expect(dbToGain(-6)).toBeCloseTo(0.501187, 5);
    expect(dbToGain(6)).toBeCloseTo(1.995262, 5);
  });
});
