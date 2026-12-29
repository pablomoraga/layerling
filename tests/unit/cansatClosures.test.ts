// [mis-mejoras] La bayoneta va por fuera de la lata: no debe pasar de 66 mm.
import { describe, expect, it } from "vitest";
import { BAYONET_MAX_CAN_MM, bayonetCapDiameter } from "@/lib/cansat/cansatParts";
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
