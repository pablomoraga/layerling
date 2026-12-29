// [mis-mejoras] Plantillas, versiones dentro del diseño, revisión de vuelo y espacio del profesor.
import { describe, expect, it } from "vitest";
import { CAN_DEFAULTS, cansatCanBody, isLooseLid, radialExtent } from "@/lib/cansat/cansatParts";
import { checkEnvelope } from "@/lib/cansat/cansatRules";
import { FLIGHT_MANUAL, flightReview } from "@/lib/cansat/flightReview";
import type { DesignVersion } from "@/lib/historyTree/historyVersions";
import { VERSIONS_FILE_NAME, mergeFiledVersions, packVersions, unpackVersions, versionsFileText, withVersionsFile } from "@/lib/historyTree/versionsFile";
import { SBC_BOARDS, SBC_BOARD_ORDER } from "@/lib/sbcBoards";
import { teacherLogin } from "@/lib/teacher/teacherAccess";
import { BOARD_BOX_DEFAULTS, BRACKET_DEFAULTS, boardBox, bracket } from "@/lib/templates/designTemplates";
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
