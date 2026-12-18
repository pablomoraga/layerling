// [mis-mejoras] Ramas del panel de historial.
import { describe, expect, it } from "vitest";
import { droppedBranch } from "@/lib/historyTree/historyVersions";
import type { WorkplaneShape } from "@/types/layerling";

const entry = (fingerprint: string, count = 1) => ({ fingerprint, shapes: Array.from({ length: count }, (_, i) => ({ id: `${fingerprint}-${i}` }) as WorkplaneShape) });

describe("droppedBranch", () => {
  it("keeps the redo steps a new step threw away", () => {
    const before = [entry("a"), entry("b"), entry("c"), entry("d", 3)];
    const after = [entry("a"), entry("b"), entry("x")];
    expect(droppedBranch(before, 1, after)).toEqual({ step: 1, steps: 2, shapes: before[3].shapes });
  });

  it("finds nothing when there was nothing to redo", () => {
    const before = [entry("a"), entry("b")];
    expect(droppedBranch(before, 1, [...before, entry("c")])).toBeNull();
  });

  it("finds nothing after a plain redo", () => {
    const before = [entry("a"), entry("b"), entry("c")];
    expect(droppedBranch(before, 0, before)).toBeNull();
  });

  it("follows the shared state when the oldest states were dropped", () => {
    const before = [entry("a"), entry("b"), entry("c"), entry("d")];
    const after = [entry("b"), entry("x")];
    expect(droppedBranch(before, 1, after)?.step).toBe(0);
  });
});
