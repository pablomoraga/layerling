// [mis-mejoras] Reglas y cálculos CanSat.
import { describe, expect, it } from "vitest";
import {
  CANSAT_RULES,
  batteryHours,
  cansatMass,
  checkEnvelope,
  descentSpeedFor,
  parachuteSize,
  printedMassG,
} from "@/lib/cansat/cansatRules";

describe("CanSat rules", () => {
  it("uses the 2026/2027 ESERO numbers", () => {
    expect(CANSAT_RULES.diameterMm).toBe(66);
    expect(CANSAT_RULES.heightMm).toBe(115);
    expect(CANSAT_RULES.maxProtrusionMm).toBe(45);
    expect([CANSAT_RULES.minMassG, CANSAT_RULES.maxMassG]).toEqual([300, 350]);
  });

  it("estimates printed mass from volume, density and infill", () => {
    // 10 cm³ of PLA, solid
    expect(printedMassG(10_000, 1.24, 1)).toBeCloseTo(12.4, 5);
    // 20 % infill with 35 % walls: 0.35 + 0.65 * 0.2 = 0.48
    expect(printedMassG(10_000, 1.24, 0.2)).toBeCloseTo(12.4 * 0.48, 5);
    expect(printedMassG(-5, 1.24)).toBe(0);
  });

  it("reports ballast needed and excess mass", () => {
    expect(cansatMass(100, 120, 30)).toMatchObject({ totalG: 250, ballastNeededG: 50, overG: 0, status: "light" });
    expect(cansatMass(150, 150, 30)).toMatchObject({ totalG: 330, ballastNeededG: 0, status: "ok" });
    expect(cansatMass(200, 150, 30)).toMatchObject({ overG: 30, status: "heavy" });
  });

  it("sizes a parachute with the drag equation", () => {
    const result = parachuteSize(330, 10, 0.8);
    // A = 2·0.33·9.81 / (1.225·100·0.8) ≈ 0.0661 m², D ≈ 290 mm
    expect(result.areaM2).toBeCloseTo(0.0661, 3);
    expect(result.diameterMm).toBeGreaterThan(285);
    expect(result.diameterMm).toBeLessThan(295);
    expect(result.flightTimeS).toBeCloseTo(100, 5);
    expect(result.descentInRange).toBe(true);
    expect(result.flightTimeOk).toBe(true);
    // 8 m/s from 1000 m takes 125 s: over the recommended 120 s
    expect(parachuteSize(330, 8, 0.8).flightTimeOk).toBe(false);
    expect(parachuteSize(330, 8, 0.8).minSpeedForFlightTimeMs).toBeCloseTo(1000 / 120, 5);
  });

  it("round-trips speed and diameter", () => {
    const { diameterMm } = parachuteSize(320, 9, 1.5);
    expect(descentSpeedFor(320, diameterMm, 1.5)).toBeCloseTo(9, 5);
  });

  it("checks the can envelope", () => {
    const inside = checkEnvelope({ minX: -20, maxX: 20, minY: 0, maxY: 110, minZ: -20, maxZ: 20 });
    expect(inside.fitsBody).toBe(true);
    const antenna = checkEnvelope({ minX: -10, maxX: 10, minY: 0, maxY: 150, minZ: -10, maxZ: 10 });
    expect(antenna.fitsBody).toBe(false);
    expect(antenna.fitsWithProtrusions).toBe(true);
    expect(antenna.topOverflowMm).toBeCloseTo(35, 5);
    const wide = checkEnvelope({ minX: -40, maxX: 40, minY: 0, maxY: 100, minZ: -5, maxZ: 5 }, 0, 0, 0, 40);
    expect(wide.sideOverflowMm).toBeCloseTo(7, 5);
    expect(wide.fitsWithProtrusions).toBe(false);
  });

  it("estimates battery life", () => {
    expect(batteryHours(2000, 200)).toBeCloseTo(8, 5);
    expect(batteryHours(2000, 0)).toBe(Infinity);
  });
});
