import path from "node:path";
import { pathToFileURL } from "node:url";
import { CLOSURE_DEFAULTS, lidOptionsFor } from "@/lib/cansat/cansatParts";
import { hookedLid } from "@/lib/cansat/hookLid";
import { targetsToManifoldSolid } from "@/lib/editorBooleans";
import { lidClosedOnBox } from "@/lib/lidGroup";
import { beforeAll, describe, expect, it } from "vitest";
import { clearanceTooSmall, leastClearance } from "@/lib/clearanceAdvice";
import { searchByIntent } from "@/lib/commandIntents";
import { getManifoldRuntime, setManifoldAssetBase } from "@/lib/editorMeshCore";
import { compareVersions } from "@/lib/historyTree/compareVersions";
import { stepMeasure } from "@/lib/historyTree/stepMeasure";
import { chosenLid, lidCoupon } from "@/lib/lidCoupon";
import { LID_DEFAULTS, lidForShapes, normalizeLidOptions } from "@/lib/lidTool";
import { libraryShapeAssets, makeShapeFromAsset } from "@/lib/shapeCatalog";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import type { WorkplaneShape } from "@/types/layerling";

const make = (kind: string, patch: Partial<WorkplaneShape>) => canonicalizeShape({ ...makeShapeFromAsset(libraryShapeAssets.find((entry) => entry.kind === kind)!, { x: 0, z: 0, elevation: 0 }), ...patch } as WorkplaneShape);
const box = (patch: Partial<WorkplaneShape> = {}) => make("box", { id: "a", name: "Caja", width: 40, depth: 60, height: 30, ...patch });

describe("cambios entre versiones", () => {
  it("dice la pared, la altura, lo añadido y lo quitado", () => {
    const shell = (amount: number) => ({ edgeTreatments: [{ kind: "shell" as const, amount, edgeCount: 0 }] });
    const changes = compareVersions([box(shell(2)), box({ id: "b", name: "Vieja" })], [box({ ...shell(3), height: 35 }), box({ id: "c", name: "Nueva" })], "es");
    expect(changes).toEqual([
      { kind: "changed", name: "Caja", lines: ["Altura: 30 mm → 35 mm", "Pared: 2 mm → 3 mm"] },
      { kind: "removed", name: "Vieja", lines: [] },
      { kind: "added", name: "Nueva", lines: [] },
    ]);
    expect(compareVersions([box()], [box()], "es")).toEqual([]);
    expect(compareVersions([box()], [box({ rotation: 90 })], "es")[0]!.lines).toEqual(["Girada"]);
    expect(compareVersions([box({ rotation: 359.99 })], [box({ rotation: 0 })], "es")).toEqual([]);
  });
  it("da la medida clave de un paso", () => {
    expect(stepMeasure([], [box()], "es", "es")).toBe("40 × 60 × 30 mm");
    expect(stepMeasure([box()], [box({ cornerFillet: 3 })], "es", "es")).toContain("0 mm → 3 mm");
    expect(stepMeasure([box()], [box({ color: "#123456" })], "es", "es")).toBe("");
  });
});

describe("holgura según el material", () => {
  it("avisa solo por debajo del mínimo y respeta lo medido", () => {
    expect(clearanceTooSmall(0.1, leastClearance("PLA", "fit", null))).toBe(false);
    expect(clearanceTooSmall(0.1, leastClearance("PETG", "fit", null))).toBe(true);
    expect(clearanceTooSmall(0.4, leastClearance("PETG", "thread", null))).toBe(false);
    expect(leastClearance("PLA", "thread", 0.25)).toBe(0.5);
  });
});

describe("buscar por intención", () => {
  const command = (id: string, label: string) => ({ id, label, group: "Herramientas" });
  const all = [command("shape-patties", "Añadir Patties"), command("split", "Dividir"), command("lid", "Tapa"), command("shape-thread", "Añadir Rosca"), command("lid-coupon", "Pieza de prueba de la tapa"), command("print-check", "Comprobar impresión"), command("export", "Exportar"), command("array", "Patrón")];
  it.each([["hacer rosca", "shape-thread"], ["cortar a la mitad", "split"], ["anillo de prueba", "lid-coupon"], ["preparar para imprimir", "print-check"], ["patrón", "array"], ["Tapa", "lid"], ["quiero exportar", "export"]])("%s", (query, id) => {
    expect(searchByIntent(all, query)[0]?.id).toBe(id);
  });
  it("sin coincidencias no inventa", () => expect(searchByIntent(all, "zzz")).toEqual([]));
});

describe("pieza de prueba de la tapa", () => {
  beforeAll(() => setManifoldAssetBase(pathToFileURL(path.resolve("node_modules/manifold-3d") + path.sep).href));
  it.each(["screw", "bayonet", "plug"] as const)("%s: borde bajo y tapa ligera, separados", async (type) => {
    expect(Object.keys(LID_DEFAULTS)).toContain("type");
    const body = make("tube", { id: "bote", name: "Bote", width: 50, depth: 50, height: 80, bevel: 4 });
    const options = normalizeLidOptions({ ...LID_DEFAULTS, type });
    const result = await lidForShapes([body], options);
    expect(result.lid, "error" in result ? String(result.error) : "").toBeTruthy();
    const lid = { ...result.lid!, lidFor: { body: "bote", options, parts: [] } } as WorkplaneShape;
    const chosen = chosenLid([body, lid], [])!;
    const made = await lidCoupon(chosen, [body, lid], { x: 0, z: 0 }, "es");
    expect(made).toHaveLength(2);
    const [rim, light] = made!;
    expect(rim!.height).toBeLessThan(40);
    expect(rim!.width).toBeCloseTo(50, 0);
    expect(light!.width).toBeCloseTo(lid.width, 1);
    expect(Math.hypot(rim!.x - light!.x, rim!.z - light!.z)).toBeGreaterThan(20);
  });
});

describe("ganchos a presión en una lata", () => {
  beforeAll(() => setManifoldAssetBase(pathToFileURL(path.resolve("node_modules/manifold-3d") + path.sep).href));
  it.each(["top", "bottom"] as const)("cierra por %s sin salirse, y el diente cabe en su ventana", async (end) => {
    const can = make("tube", { id: "lata", name: "Lata", width: 64, depth: 64, height: 100, bevel: 2, elevation: 0 });
    const options = normalizeLidOptions({ ...LID_DEFAULTS, ...lidOptionsFor({ ...CLOSURE_DEFAULTS, closure: "hooks" }) });
    const plain = await lidForShapes([can], options);
    const lid = { ...plain.lid!, lidFor: { body: "lata", options, parts: [] } } as WorkplaneShape;
    const made = await hookedLid(lid, can, end);
    if (made === "wall") throw new Error("pared");
    expect(made.lid.width).toBeCloseTo(lid.width, 1);
    expect(made.lid.height).toBeCloseTo(lid.height, 1);
    expect(made.windows).toHaveLength(4);
    // Cerrada sobre la lata con ventanas no choca; sin ventanas, sí.
    const runtime = await getManifoldRuntime();
    const solid = (shapes: WorkplaneShape[]) => targetsToManifoldSolid(runtime, shapes, [])!;
    const closed = solid([lidClosedOnBox(made.lid, plain.closed!)]);
    const placed = end === "top" ? closed : closed.translate([0, -50, 0]).rotate([180, 0, 0]).translate([0, 50, 0]);
    const windows = solid(made.windows.map((window) => ({ ...window, hole: false })));
    const wall = solid([can]);
    expect(wall.intersect(placed).volume()).toBeGreaterThan(20);
    expect(wall.subtract(windows).intersect(placed).volume()).toBeLessThan(0.5);
    expect(closed.decompose()).toHaveLength(1);
  });
  it("una pared que no está donde muerden los dientes da aviso", async () => {
    const can = make("tube", { id: "lata", width: 64, depth: 64, height: 100, bevel: 2, elevation: 0 });
    const options = normalizeLidOptions({ ...LID_DEFAULTS, type: "plug", depth: 14 });
    const lid = { ...(await lidForShapes([can], options)).lid!, lidFor: { body: "lata", options, parts: [] } } as WorkplaneShape;
    expect(await hookedLid(lid, { ...can, bevel: 0.8 }, "top")).toBe("wall");
  });
});
