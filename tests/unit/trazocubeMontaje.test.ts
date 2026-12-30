import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { fitTogether, isAssembly, mountParts, partsOfSet, separateParts } from "@/lib/assembly/assembly";
import { hookedLid } from "@/lib/cansat/hookLid";
import { CAN_DEFAULTS, CLOSURE_DEFAULTS, cansatCanBody, lidOptionsFor } from "@/lib/cansat/cansatParts";
import { buildGroupedShapeFromSelection } from "@/lib/editorBooleans";
import { boundsForShapes, setManifoldAssetBase } from "@/lib/editorMeshCore";
import { lidTargets } from "@/lib/closedLid";
import { lidForShapes, normalizeLidOptions } from "@/lib/lidTool";
import { lookAroundStep } from "@/lib/lookAround";
import { solid } from "@/lib/templates/solids";
import { ungroupedParts } from "@/lib/ungroupAllLevels";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import type { WorkplaneShape } from "@/types/layerling";

beforeAll(() => setManifoldAssetBase(pathToFileURL(path.resolve("node_modules/manifold-3d") + path.sep).href));
const box = (x: number, elevation: number, width: number, height: number, name = "Pieza", hole = false) =>
  solid("box", { x, z: 0, elevation }, { width, depth: width, height }, { name, hole });
const cut = async (shapes: WorkplaneShape[], name: string) => canonicalizeShape({ ...(await buildGroupedShapeFromSelection(shapes, 500_000)).group!, name });
const cup = () => cut([box(0, 0, 40, 30), box(0, 2, 36, 40, "Hueco", true)], "Caja");
const part = (group: WorkplaneShape, name: string) => ungroupedParts(group).find((shape) => shape.name === name)!;

describe("encajar", () => {
  it("una pieza más pequeña baja hasta el fondo de la caja", async () => {
    const made = (await fitTogether(await cup(), box(90, 0, 35, 10), "Conjunto"))!;
    expect(made.inside).toBe(true);
    expect(isAssembly(made.group)).toBe(true);
    const inner = part(made.group, "Pieza");
    expect([inner.x, inner.z]).toEqual([0, 0]);
    expect(inner.elevation).toBeCloseTo(2, 1);
  });
  it("una que no cabe queda apoyada encima, y lo dice", async () => {
    const made = (await fitTogether(box(90, 0, 39, 5), await cup(), "Conjunto"))!;
    expect(made.inside).toBe(false);
    expect(part(made.group, "Pieza").elevation).toBeCloseTo(30, 1);
  });
  it("un pasador entra en el orificio aunque no esté en el centro", async () => {
    const hole = solid("cylinder", { x: 12, z: 8, elevation: -1 }, { width: 6, depth: 6, height: 12 }, { hole: true });
    const plate = await cut([box(0, 0, 40, 8), hole], "Placa");
    const peg = solid("cylinder", { x: 70, z: 0, elevation: 0 }, { width: 5.6, depth: 5.6, height: 20 }, { name: "Pasador" });
    const made = (await fitTogether(plate, peg, "Conjunto"))!;
    expect(made.inside).toBe(true);
    const placed = part(made.group, "Pasador");
    expect([placed.x, placed.z, placed.elevation]).toEqual([12, 8, 0]);
  });
});

describe("tapas del CanSat", () => {
  for (const closure of ["thread", "bayonet", "press", "click", "screws", "hooks"] as const) it(`la de ${closure} cierra con la placa sobre el borde`, async () => {
    const can = { ...cansatCanBody({ x: 0, z: 0, elevation: 0 } as never, { ...CAN_DEFAULTS, heightMm: 60 }, "Lata"), id: "lata" };
    const { hooks: _hooks, ...chosen } = lidOptionsFor({ ...CLOSURE_DEFAULTS, closure });
    const options = normalizeLidOptions(chosen);
    const made = await lidForShapes(lidTargets(can), options);
    const flat = { ...made.lid!, name: "Tapa", x: 100, lidFor: { body: can.id, options } } as WorkplaneShape;
    const hooked = closure === "hooks" ? await hookedLid(flat, can, "top") : null;
    const lid = hooked && hooked !== "wall" ? { ...hooked.lid, name: "Tapa" } : flat;
    const fitted = (await fitTogether(can, lid, "Conjunto"))!;
    expect(fitted.inside).toBe(true);
    const bounds = boundsForShapes([part(fitted.group, "Tapa")]);
    expect(bounds.maxY).toBeCloseTo(boundsForShapes([can]).maxY + options.thickness, 1);
    expect((bounds.minX + bounds.maxX) / 2).toBeCloseTo(0, 1);
  });
});

describe("tapa taladrada", () => {
  it("la tapa con agujeros para los cordones también cierra", async () => {
    const can = { ...cansatCanBody({ x: 0, z: 0, elevation: 0 } as never, { ...CAN_DEFAULTS, heightMm: 60 }, "Lata"), id: "lata" };
    const { hooks: _hooks, ...chosen } = lidOptionsFor({ ...CLOSURE_DEFAULTS });
    const options = normalizeLidOptions(chosen);
    const lid = { ...(await lidForShapes(lidTargets(can), options)).lid!, name: "Tapa", id: "tapa", lidFor: { body: can.id, options } } as WorkplaneShape;
    const hole = solid("cylinder", { x: lid.x + 10, z: lid.z, elevation: -1 }, { width: 4, depth: 4, height: 30 }, { hole: true });
    const drilled = canonicalizeShape({ ...(await cut([lid, hole], "Tapa")), lidFor: undefined });
    const fitted = (await fitTogether(can, drilled, "Conjunto"))!;
    expect(fitted.inside).toBe(true);
    expect(boundsForShapes([fitted.group]).maxY).toBeCloseTo(boundsForShapes([can]).maxY + options.thickness, 1);
  });
});

describe("montar y separar", () => {
  it("separa en orden sobre la cama y vuelve a montar en el mismo sitio", async () => {
    const { group } = (await fitTogether(await cup(), box(90, 0, 35, 10), "Conjunto"))!;
    const loose = separateParts(group, 200);
    expect(loose).toHaveLength(2);
    expect(loose[0]!.name).toBe("Caja");
    const [a, b] = loose.map((shape) => boundsForShapes([shape]));
    for (const bounds of [a!, b!]) expect(bounds.minY).toBeCloseTo(0, 3);
    expect(b!.minX).toBeGreaterThan(a!.maxX + 5);
    // Con una elegida basta, y las demás piezas del diseño no se tocan.
    const other = box(-150, 0, 10, 10, "Otra");
    expect(partsOfSet([other, ...loose], [loose[1]!])).toHaveLength(2);
    const again = (await mountParts([other, ...loose], [loose[1]!], "Conjunto"))!;
    expect(again.used).toHaveLength(2);
    expect(part(again.group, "Pieza").elevation).toBeCloseTo(2, 1);
    expect(part(again.group, "Pieza").x).toBeCloseTo(0, 3);
  });
  it("una pieza que no cabe en la fila pasa a la siguiente", async () => {
    const { group } = (await mountParts([], [box(0, 0, 40, 5), box(50, 0, 40, 5), box(100, 0, 40, 5)], "Conjunto"))!;
    const rows = new Set(separateParts(group, 90).map((shape) => Math.round(shape.z)));
    expect(rows.size).toBe(2);
  });
  it("una tapa va a su cuerpo y, al separar, vuelve a quedar como se imprime", async () => {
    const body = await cup();
    const made = await lidForShapes(lidTargets(body), normalizeLidOptions({ type: "plug" }));
    const lid = { ...made.lid!, name: "Tapa", lidFor: { ...made.lid!.lidFor!, body: body.id } };
    const fitted = (await fitTogether(lid, body, "Conjunto"))!;
    expect(fitted.inside).toBe(true);
    expect(boundsForShapes([part(fitted.group, "Tapa")]).maxY).toBeGreaterThan(30);
    const loose = separateParts(fitted.group, 200).find((shape) => shape.name === "Tapa")!;
    expect(boundsForShapes([loose]).minY).toBeCloseTo(0, 3);
    for (const axis of ["rotation", "rotationX", "rotationZ"] as const) expect(loose[axis] ?? 0).toBeCloseTo(lid[axis] ?? 0, 3);
  });
});

describe("ver en 360°", () => {
  it("la vuelta es exacta aunque los fotogramas lleguen a destiempo", () => {
    let left = 360, turned = 0;
    for (let i = 0; left > 0 && i < 5000; i += 1) {
      const step = lookAroundStep(left, [16, 5, 400, 33][i % 4]!);
      turned += step.turn;
      left = step.left;
    }
    expect(turned).toBeCloseTo(360, 6);
  });
});
