// [mis-mejoras] Plantillas, versiones dentro del diseño, revisión de vuelo y espacio del profesor.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { setManifoldAssetBase } from "@/lib/editorMeshCore";
import { CAN_DEFAULTS, cansatCanBody, isLooseLid, radialExtent } from "@/lib/cansat/cansatParts";
import { checkEnvelope } from "@/lib/cansat/cansatRules";
import { FLIGHT_MANUAL, flightReview } from "@/lib/cansat/flightReview";
import type { DesignVersion } from "@/lib/historyTree/historyVersions";
import { VERSIONS_FILE_NAME, mergeFiledVersions, packVersions, unpackVersions, versionsFileText, withVersionsFile } from "@/lib/historyTree/versionsFile";
import { KEYESTUDIO_ORDER, boardFromFile, boardToFile, electronicsMass } from "@/lib/electronics/keyestudioBoards";
import { SBC_BOARDS, SBC_BOARD_ORDER, normalizeSbcBoardSettings, sbcBoardExtent, sbcBoardSolids } from "@/lib/sbcBoards";
import { teacherLogin } from "@/lib/teacher/teacherAccess";
import { BOARD_BOX_DEFAULTS, BRACKET_DEFAULTS, boardBox, bracket, freeSpot } from "@/lib/templates/designTemplates";
import { strFromU8, unzipSync } from "fflate";
import { editorHistoryEntry } from "@/lib/editorHistory";
import { exportLylProject, importLylProject } from "@/lib/lylProject";
import { makeShapeFromAsset, toolbarShapeAssets } from "@/lib/shapeCatalog";
import { DEFAULT_SNAP_GRID, DEFAULT_WORKPLANE_WORKSPACE } from "@/lib/workplaneSettings";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import type { WorkplaneShape } from "@/types/layerling";

const version = (id: string, extra: Partial<DesignVersion> = {}): DesignVersion => ({ id, name: `Versión ${id} ñ`, kind: "version", at: Number(id), step: 1, shapes: [{ id: `s${id}` } as WorkplaneShape], ...extra });

describe("versions inside the design", () => {
  it("come back as they were saved, and replace the file rather than adding another", async () => {
    let files = await withVersionsFile([], await packVersions([version("1")]));
    files = await withVersionsFile(files, await packVersions([version("1"), version("2")]));
    expect(files.map((file) => file.name)).toEqual([VERSIONS_FILE_NAME]);
    const back = await unpackVersions(versionsFileText(files) ?? "");
    expect(back?.map(({ name, shapes }) => ({ name, shapes }))).toEqual([version("1"), version("2")].map(({ name, shapes }) => ({ name, shapes })));
    expect(await withVersionsFile(files, null)).toEqual([]);
  });

  it("bring every mesh back exactly, and store a repeated one once", async () => {
    const corner = (i: number) => [Math.sin(i % 40) / 3, (i % 7) * 0.1, i % 40];
    const positions = Array.from({ length: 6000 }, (_, i) => corner(i)).flat();
    const mesh = (id: string) => version(id, { shapes: [{ id, importedMesh: { positions } } as unknown as WorkplaneShape] });
    const one = await packVersions([mesh("1")]);
    const two = await packVersions([mesh("1"), mesh("2")]);
    expect((await unpackVersions(two))?.map((entry) => entry.shapes)).toEqual([mesh("1").shapes, mesh("2").shapes]);
    expect(one.length).toBeLessThan(JSON.stringify(positions).length / 5);
    expect(two.length).toBeLessThan(one.length * 1.2);
  });

  it("ignores a file that is not one of ours", async () => {
    expect(await unpackVersions("notas")).toBeNull();
    expect(await unpackVersions("layerling-versions:1:%%%")).toBeNull();
  });

  it("keeps what only this browser has and drops what was deleted elsewhere", () => {
    const local = [version("1", { filed: true }), version("2", { filed: true }), version("3"), version("4", { kind: "branch" })];
    expect(mergeFiledVersions([version("1", { filed: true })], local).map((entry) => entry.id)).toEqual(["1", "3", "4"]);
  });
});

describe("a CanSat's lid", () => {
  const lid = { id: "l", lidFor: { body: "c", parts: [] } } as unknown as WorkplaneShape;
  const can = { id: "c", cansatRole: "can" } as WorkplaneShape;
  it("is still a loose lid once drilled, but not when grouped with its can", () => {
    expect(isLooseLid(lid)).toBe(true);
    expect(isLooseLid({ id: "g", groupedShapes: [lid] } as WorkplaneShape)).toBe(true);
    expect(isLooseLid({ id: "g", groupedShapes: [lid, can] } as WorkplaneShape)).toBe(false);
    expect(isLooseLid(can)).toBe(false);
  });
});

describe("the can's width", () => {
  it("is the body's own, not the diagonal of its box", () => {
    const can = cansatCanBody({ x: 5, z: 0, elevation: 0 }, CAN_DEFAULTS, "lata");
    expect(can.kind).toBe("vase");
    expect(radialExtent(can, { minX: -27, maxX: 37, minZ: -32, maxZ: 32 }, 5, 0)).toBeCloseTo(32, 1);
  });
});

describe("flight review", () => {
  const envelope = checkEnvelope({ minX: -32, maxX: 32, minY: 0, maxY: 100, minZ: -32, maxZ: 32 }, 0, 0, 0, 32);
  it("is ready only with everything measured and checked", () => {
    const all = { envelope, mass: "ok" as const, hasLid: true, hasCords: true, done: FLIGHT_MANUAL };
    expect(flightReview(all).state).toBe("ok");
    expect(flightReview({ ...all, done: [] })).toMatchObject({ state: "todo", left: FLIGHT_MANUAL.length });
    expect(flightReview({ ...all, mass: "heavy" }).state).toBe("bad");
    expect(flightReview({ ...all, mass: null }).state).toBe("todo");
  });
});

describe("templates", () => {
  it("make a box with a sound size for every board", () => {
    for (const board of SBC_BOARD_ORDER) {
      const { body, cavity, inside } = boardBox({ ...BOARD_BOX_DEFAULTS, board }, { x: 0, z: 0 }, "caja");
      expect(body.width - cavity.width).toBeCloseTo(2 * BOARD_BOX_DEFAULTS.wallMm);
      expect(cavity.width).toBeGreaterThan(SBC_BOARDS[board].width);
      expect(inside.some((shape) => !shape.hole)).toBe(true);
      for (const shape of inside) expect(Math.abs(shape.x) + shape.width / 2).toBeLessThan(body.width / 2 + 2);
    }
  });
  it("keep the bracket's screw holes inside its plates and off the rib", () => {
    const { rest } = bracket(BRACKET_DEFAULTS, { x: 0, z: 0 }, "escuadra");
    const holes = rest.filter((shape) => shape.hole);
    expect(holes).toHaveLength(4);
    for (const hole of holes) {
      expect(Math.abs(hole.x) + hole.width / 2).toBeLessThan(BRACKET_DEFAULTS.widthMm / 2 - 2);
      expect(Math.abs(hole.x) - hole.width / 2).toBeGreaterThan(BRACKET_DEFAULTS.thicknessMm / 2);
    }
  });
});

describe("teacher space", () => {
  it("does not open with another user or password", async () => {
    expect(await teacherLogin("admin", "otra")).toBe(false);
    expect(await teacherLogin("alumno", "otra")).toBe(false);
  });
});

describe("Keyestudio boards", () => {
  it("keep every hole and part on the board, none in another's place", () => {
    for (const id of KEYESTUDIO_ORDER) {
      const board = SBC_BOARDS[id];
      expect(board.type).toBe(id);
      for (const hole of board.holes) {
        const r = (hole[2] ?? board.holeDiameter) / 2;
        expect(hole[0] - r > 0 && hole[0] + r < board.width && hole[1] - r > 0 && hole[1] + r < board.depth, `${id} hole`).toBe(true);
      }
      board.parts.forEach((a, i) => {
        expect(a.x1 > a.x0 && a.y1 > a.y0 && a.height > 0 && a.x0 < board.width && a.x1 > 0 && a.y0 < board.depth && a.y1 > 0, `${id} ${a.name}`).toBe(true);
        for (const b of board.parts.slice(i + 1)) {
          const apart = Boolean(a.underside) !== Boolean(b.underside) || a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0;
          expect(apart, `${id}: ${a.name} / ${b.name}`).toBe(true);
        }
      });
    }
  });

  it("measure what Keyestudio says they measure", () => {
    const size = (id: (typeof KEYESTUDIO_ORDER)[number]) => {
      const e = sbcBoardExtent(SBC_BOARDS[id]);
      return [e.maxX - e.minX, e.maxY - e.minY, e.height - e.bottom];
    };
    const near = (id: (typeof KEYESTUDIO_ORDER)[number], wanted: Array<number | null>, within: number) =>
      size(id).forEach((value, i) => wanted[i] === null || expect(Math.abs(value - wanted[i]!), `${id} ${i}: ${value}`).toBeLessThanOrEqual(within));
    near("ksEsp32Core", [55, 26, 13], 0.1);
    near("ksRev4", [75, 54, null], 0.7);
    near("ksDht22", [43, 26, 9], 0.1);
    near("ksGps", [53, 26, null], 0.3);
    near("ksNanoPlus", [45, 18, 18], 1);
    // Seen from above; its height includes the pins' solder.
    near("ksUltrasonic", [49, null, null], 0.1);
  });

  it("draw the angled pins one by one, but open a wall for their plug as one", () => {
    const pins = (clearance: number, reach: number) => sbcBoardSolids(SBC_BOARDS.ksBmp280, clearance, reach).filter((solid) => solid.name === "pins");
    expect(pins(0, 0)).toHaveLength(6);
    expect(pins(0.4, 4)).toHaveLength(1);
    expect(pins(0.4, 4)[0].x1).toBeCloseTo(40.4, 6);
  });

  it("are weighed once each, also in a group, and openings weigh nothing", () => {
    const board = (id: string, extra = {}) => ({ id, sbcBoard: { board: id, clearance: 0 }, ...extra }) as unknown as WorkplaneShape;
    const group = { id: "g", groupedShapes: [board("ksRev4"), board("ksBmp280", { hole: true })] } as unknown as WorkplaneShape;
    expect(electronicsMass([board("ksDht22"), group, board("pi5")])).toEqual({ massG: 32.9, count: 3, unknown: 1, estimated: false });
  });

  it("go into the file so that the original layerling opens it too", () => {
    const definition: Record<string, unknown> = { id: "a", sbcBoard: { board: "ksGps", clearance: 0.2, reach: 0 } };
    boardToFile(definition);
    expect(definition.sbcBoard).toBeUndefined();
    boardFromFile(definition, normalizeSbcBoardSettings);
    expect(definition).toEqual({ id: "a", sbcBoard: { board: "ksGps", clearance: 0.2, reach: 0 } });
    const original: Record<string, unknown> = { sbcBoard: { board: "pi5", clearance: 0 } };
    boardToFile(original);
    expect(original).toEqual({ sbcBoard: { board: "pi5", clearance: 0 } });
  });

  it("stand in their box with room for the pins under them", () => {
    const { boardAt } = boardBox({ ...BOARD_BOX_DEFAULTS, board: "ksEsp32Core" }, { x: 0, z: 0 }, "caja");
    expect(boardAt - BOARD_BOX_DEFAULTS.wallMm).toBeCloseTo(9.3, 6);
  });
});

describe("a design file with a Keyestudio board", () => {
  it("brings the board back, and names no board the original layerling does not know", async () => {
    const box = makeShapeFromAsset(toolbarShapeAssets.find((asset) => asset.id === "box")!);
    const shape = canonicalizeShape({ ...box, id: "gps", sbcBoard: { board: "ksGps", clearance: 0.2, reach: 3 } });
    const file = await exportLylProject({
      projectId: "p", projectName: "P", createdAt: 1_700_000_000_000, modifiedAt: 1_700_000_100_000, shapes: [shape],
      history: [editorHistoryEntry([shape], [])], historyIndex: 0, assets: [], workspace: DEFAULT_WORKPLANE_WORKSPACE, snapGrid: DEFAULT_SNAP_GRID, placementElevation: 0,
    });
    expect(strFromU8(unzipSync(file)["project.json"])).not.toContain('"sbcBoard"');
    expect((await importLylProject(file)).shapes[0].sbcBoard).toEqual({ board: "ksGps", clearance: 0.2, reach: 3 });
  });
});

describe("the free spot for a new part", () => {
  it("is the middle when it is free, and otherwise beside what stands there", () => {
    const part = { width: 30, depth: 20 };
    expect(freeSpot(part, [], { x: 5, z: 5 })).toEqual({ x: 5, z: 5 });
    const there = { x: 5, z: 5, width: 40, depth: 40, height: 10 } as WorkplaneShape;
    const spot = freeSpot(part, [there], { x: 5, z: 5 });
    expect(Math.abs(spot.x - 5) >= 39 || Math.abs(spot.z - 5) >= 34).toBe(true);
  });
});

describe("el nombre propio", () => {
  it("dice TrazoCube en la interfaz y deja el nombre original donde se habla del original", async () => {
    const { ownBrandText: brand, originalBrandText } = await import("@/lib/ownBrand");
    const ownBrandText = (language: "es" | "en", key: string, text: string) => brand(language, key, text, true);
    const { MESSAGES_ES } = await import("@/lib/messages.es");
    const shown = Object.entries(MESSAGES_ES as Record<string, string>).map(([key, text]) => ownBrandText("es", key, text));
    expect(shown.filter((text) => text.includes("TrazoCube")).length).toBeGreaterThan(50);
    expect(ownBrandText("es", "welcome.teaserTitle", "Te damos la bienvenida a layerling")).toBe("Te damos la bienvenida a TrazoCube");
    expect(ownBrandText("es", "x", "LAYERLING\nES LO")).toBe("TRAZOCUBE\nES LO");
    for (const same of ["layerling_set_history_view", "https://layerling.com", "Export to layerling", "«Start layerling»"]) expect(ownBrandText("es", "x", same)).toBe(same);
    expect(ownBrandText("es", "dashboard.sponsor", "Donar a layerling")).toBe("Donar a layerling");
    expect(originalBrandText("Abrir en TrazoCube")).toBe("Abrir en layerling");
  });
});

describe("vista explosionada", () => {
  const box = (min: [number, number, number], max: [number, number, number]) => ({ min, max });
  it("saca lo de dentro, deja la tapa encima y no mezcla el orden", async () => {
    const { explodeOffsets } = await import("@/lib/explodedView");
    const can = box([0, 0, 0], [60, 100, 60]);
    const board = box([10, 30, 10], [50, 70, 50]);
    const lid = box([0, 100, 0], [60, 105, 60]);
    const offsets = explodeOffsets([lid, board, can], "y", 10);
    expect(offsets).toEqual([60, 80, 0]);
  });
  it("saca por la boca lo que está al fondo de una caja", async () => {
    const { explodeOffsets } = await import("@/lib/explodedView");
    const box3 = box([0, 0, 0], [60, 30, 32]);
    const board = box([2, 3, 2], [58, 16, 30]);
    const lid = box([0, 26, 0], [60, 32, 32]);
    // La caja se queda, la placa sale por encima de ella y la tapa queda sobre la placa.
    expect(explodeOffsets([box3, lid, board], "y", 10)).toEqual([0, 37 + 16 + 10 - 26, 37]);
  });
  it("sube juntas las piezas iguales y deja quietas las que están al lado", async () => {
    const { explodeOffsets } = await import("@/lib/explodedView");
    const base = box([0, 0, 0], [50, 5, 50]);
    const screws = [2, 40].map((x) => box([x, 3, 2], [x + 4, 12, 6]));
    const beside = box([80, 0, 0], [90, 20, 10]);
    const [still, one, two, apart] = explodeOffsets([base, ...screws, beside], "y", 10);
    expect([still, one, two, apart]).toEqual([0, 12, 12, 0]);
    expect(explodeOffsets([], "x")).toEqual([]);
  });
});

describe("las tapas en la vista explosionada", () => {
  it("pone cada tapa sobre el extremo para el que se hizo y no cambia la original", async () => {
    setManifoldAssetBase(pathToFileURL(path.resolve("node_modules/manifold-3d") + path.sep).href);
    const { withLidsInPlace } = await import("@/lib/explodedLids");
    const { lidForShapes, normalizeLidOptions } = await import("@/lib/lidTool");
    const { lidBodyUp } = await import("@/lib/lidGroup");
    const body = { id: "tube", name: "Tubo", kind: "tube", color: "#2f86dd", x: 0, z: 0, width: 60, depth: 60, height: 100, size: 60, rotation: 0, elevation: 0, bevel: 2 } as never as import("@/types/layerling").WorkplaneShape;
    const options = { type: "cap" };
    const made = await lidForShapes([body], normalizeLidOptions(options));
    expect(made.lid, made.error).toBeTruthy();
    const lid = { ...made.lid!, id: "lid", x: 90, lidFor: { body: "tube", options, up: lidBodyUp(body) } };
    const under = { ...lid, id: "under", x: -90, lidFor: { ...lid.lidFor, up: [0, -1, 0] as [number, number, number] } };
    const [, top, bottom] = await withLidsInPlace([body, lid, under]);
    const middle = (shape: { elevation?: number; height: number }) => (shape.elevation ?? 0) + shape.height / 2;
    expect([top!.x, top!.z, bottom!.x, bottom!.z].every((value) => Math.abs(value) < 0.1)).toBe(true);
    expect(middle(top!)).toBeGreaterThan(90);
    expect(middle(bottom!)).toBeLessThan(10);
    expect(middle(top!) + middle(bottom!)).toBeCloseTo(100, 1);
    expect(lid.x).toBe(90);
  }, 60000);
});
