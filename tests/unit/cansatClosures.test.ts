// [mis-mejoras] La bayoneta va por fuera de la lata: no debe pasar de 66 mm.
import { describe, expect, it } from "vitest";
import { BAYONET_MAX_CAN_MM, CLOSURE_DEFAULTS, bayonetCapDiameter, cansatCordHoles, closureTestTube } from "@/lib/cansat/cansatParts";
import { CANSAT_RULES } from "@/lib/cansat/cansatRules";

describe("CanSat bayonet", () => {
  it("matches the caps the lid tool makes", () => {
    expect(bayonetCapDiameter(64)).toBeCloseTo(70.8, 1);
    expect(bayonetCapDiameter(56)).toBeCloseTo(62.4, 1);
  });

  it("knows the widest can that keeps the cap within the rules", () => {
    expect(bayonetCapDiameter(BAYONET_MAX_CAN_MM)).toBeLessThanOrEqual(CANSAT_RULES.diameterMm);
    expect(bayonetCapDiameter(BAYONET_MAX_CAN_MM + 0.5)).toBeGreaterThan(CANSAT_RULES.diameterMm);
  });
});

describe("CanSat test ring and cord holes", () => {
  it("makes the test ring tall enough for the thread", () => {
    const at = { x: 0, z: 0, elevation: 0 };
    const can = { outerMm: 64, wallMm: 2 };
    expect(closureTestTube(at, can, CLOSURE_DEFAULTS, "t")).toMatchObject({ width: 64, height: 12, bevel: 2 });
    expect(closureTestTube(at, can, { ...CLOSURE_DEFAULTS, threadPitch: 4, threadTurns: 4 }, "t").height).toBe(20);
  });

  it("puts four holes through the lid, round its middle", () => {
    const holes = cansatCordHoles({ x: 74, z: 5, elevation: 0, width: 64, height: 10 }, "c");
    expect(holes).toHaveLength(4);
    for (const hole of holes) {
      expect(hole.hole).toBe(true);
      expect(Math.hypot(hole.x - 74, hole.z - 5)).toBeCloseTo(20, 5);
      expect(hole.elevation ?? 0).toBeLessThan(0);
      expect((hole.elevation ?? 0) + hole.height).toBeGreaterThan(10);
    }
  });
});
