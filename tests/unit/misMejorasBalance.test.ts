import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { balance, ballastPlace, meshCentre, type CanStand } from "@/lib/cansat/balance";
import { cansatLoads, canStand, centreMarks } from "@/lib/cansat/balanceShapes";
import { CAN_DEFAULTS, cansatCanBody, ownPart } from "@/lib/cansat/cansatParts";
import { exportSolidVolume, visibleExportShapes } from "@/lib/editorBooleans";
import { editorHistoryEntry } from "@/lib/editorHistory";
import { electronicsMass } from "@/lib/electronics/keyestudioBoards";
import { exportLylProject, importLylProject } from "@/lib/lylProject";
import { makeShapeFromAsset, toolbarShapeAssets } from "@/lib/shapeCatalog";
import { DEFAULT_SNAP_GRID, DEFAULT_WORKPLANE_WORKSPACE } from "@/lib/workplaneSettings";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import type { WorkplaneShape } from "@/types/layerling";

const can: CanStand = { x: 10, z: -5, bottom: 0, top: 100, radius: 33 };
const battery = (at: Partial<WorkplaneShape>) => canonicalizeShape({ ...ownPart({ name: "AA", width: 14.5, depth: 14.5, height: 50, massG: 23 }, true), ...at });

describe("the middle of a mesh", () => {
  it("is the centroid of the volume, wherever it stands: a tetrahedron's is the mean of its corners", () => {
    const vertices: [number, number, number][] = [[100, 50, 20], [104, 50, 20], [100, 58, 20], [100, 50, 32]];
    const faces: [number, number, number][] = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]];
    meshCentre({ vertices, faces }, 64).forEach((value, axis) => expect(value).toBeCloseTo([101, 52, 23][axis], 6));
  });

  it("comes with the export's measure in the design's own coordinates", async () => {
    const box = makeShapeFromAsset(toolbarShapeAssets.find((asset) => asset.id === "box")!);
    const { parts } = await exportSolidVolume([canonicalizeShape({ ...box, width: 10, depth: 20, height: 30, x: 40, z: -25, elevation: 5 })]);
    expect(parts).toHaveLength(1);
    parts[0].centre!.forEach((value, axis) => expect(value).toBeCloseTo([40, 20, -25][axis], 3));
  });
});

describe("the CanSat's balance", () => {
  it("weighs the parts and the electronics that are not drawn", () => {
    const state = balance([{ grams: 100, at: [20, 60, -5] }], { grams: 100, heightMm: 20 }, can)!;
    expect(state).toMatchObject({ massG: 200, heightMm: 40, offX: 5, offZ: 0, offsetMm: 5, outside: 0, low: true, hangs: "ok" });
    expect(state.tiltDeg).toBeCloseTo((Math.atan2(5, 60) * 180) / Math.PI, 6);
  });

  it("leaves out what stands beside the can, and has nothing to say without any mass", () => {
    expect(balance([{ grams: 50, at: [150, 10, 0] }], { grams: 100, heightMm: 30 }, can)).toMatchObject({ massG: 100, outside: 1, offsetMm: 0 });
    expect(balance([], { grams: 0, heightMm: 30 }, can)).toBeNull();
  });

  it("puts the missing ballast where it brings the middle back to the axis", () => {
    const load = { grams: 200, at: [16, 40, 3] as [number, number, number] };
    const state = balance([load], { grams: 0, heightMm: 0 }, can)!;
    const place = ballastPlace(state, 120, can)!;
    expect(place.enough).toBe(true);
    const after = balance([load, { grams: 120, at: [can.x + place.x, 5, can.z + place.z] }], { grams: 0, heightMm: 0 }, can)!;
    expect(after.offsetMm).toBeCloseTo(0, 6);
    expect(ballastPlace(state, 5, can)!.enough).toBe(false);
    expect(ballastPlace(state, 0, can)).toBeNull();
  });

  it("counts a lid lying beside the can as closed on it", () => {
    const body = canonicalizeShape({ ...cansatCanBody({ x: 0, z: 0, elevation: 0 }, CAN_DEFAULTS, "can"), id: "can" });
    const stand = canStand([body])!;
    const lid = canonicalizeShape({ ...ownPart({ name: "lid", width: 60, depth: 60, height: 4, massG: 1 }, true), massG: undefined, id: "lid", x: 80, lidFor: { body: "can", options: {} } });
    const { loads, ownG } = cansatLoads([body, lid, battery({ id: "aa", x: 10, elevation: 10 })], [{ grams: 12, at: [80, 2, 0] }], stand);
    expect(loads[0].at).toEqual([stand.x, stand.top, stand.z]);
    expect(ownG).toBe(23);
    // The closure's test ring has a lid of its own, which closes that ring and not the can.
    const ring = { ...lid, id: "ring", lidFor: undefined, z: 80 };
    const ringLid = { ...lid, lidFor: { body: "ring", options: {} } };
    expect(cansatLoads([body, ring, ringLid], [{ grams: 12, at: [80, 2, 0] }], stand).loads[0].at).toEqual([80, 2, 0]);
    loads[1].at.forEach((value, axis) => expect(value).toBeCloseTo([10, 35, 0][axis], 3));
  });
});

describe("batteries and the mark", () => {
  it("weigh, but are not printed", () => {
    const aa = battery({ id: "aa" });
    expect(electronicsMass([aa])).toMatchObject({ count: 1, massG: 23 });
    expect(visibleExportShapes([aa, ...centreMarks([0, 40, 0], "cog")]).visible).toEqual([]);
  });

  it("keep their mass in the file", async () => {
    const aa = battery({ id: "aa" });
    const file = await exportLylProject({
      projectId: "p", projectName: "P", createdAt: 1_700_000_000_000, modifiedAt: 1_700_000_100_000, shapes: [aa],
      history: [editorHistoryEntry([aa], [])], historyIndex: 0, assets: [], workspace: DEFAULT_WORKPLANE_WORKSPACE, snapGrid: DEFAULT_SNAP_GRID, placementElevation: 0,
    });
    expect(strFromU8(unzipSync(file)["project.json"])).toContain('"massG"');
    expect((await importLylProject(file)).shapes[0].massG).toBe(23);
  });
});
