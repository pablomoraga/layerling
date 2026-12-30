import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { BRICK_KINDS, BRICK_OPTION_DEFAULTS, PERFORATED_DEFAULTS, PERFORATED_KINDS, brickPart, perforatedPart } from "@/lib/bricks/bricksParts";
import { targetsToManifoldSolid } from "@/lib/editorBooleans";
import { getManifoldRuntime, setManifoldAssetBase } from "@/lib/editorMeshCore";
import { CAR_DEFAULTS, CAR_RULES, carChecks, carLayout, co2Car } from "@/lib/templates/co2Car";
import { DRONE_DEFAULTS, DRONE_MOTORS, droneBudget, droneFrame, droneSpan, type DroneMotor } from "@/lib/templates/droneFrame";
import { freeSpot } from "@/lib/templates/designTemplates";
import { DRAWER_DEFAULTS, drawerBox, drawerBoxes } from "@/lib/templates/drawerOrganizer";
import type { WorkplaneShape } from "@/types/layerling";

beforeAll(() => setManifoldAssetBase(pathToFileURL(path.resolve("node_modules/manifold-3d") + path.sep).href));
const at = { x: 0, z: 0 };
const measure = async (added: WorkplaneShape[], holes: WorkplaneShape[]) => {
  const runtime = await getManifoldRuntime();
  const solid = (shapes: WorkplaneShape[]) => targetsToManifoldSolid(runtime, shapes.map((shape) => ({ ...shape, hole: false })), [])!;
  const whole = solid(added).subtract(solid(holes));
  return { whole, pieces: whole.decompose().length, box: whole.boundingBox(), volume: whole.volume() };
};

describe("minidrón", () => {
  it.each(Object.keys(DRONE_MOTORS) as DroneMotor[])("motor %s: una pieza, hélices libres", async (motor) => {
    const options = { ...DRONE_DEFAULTS, motor, propMm: DRONE_MOTORS[motor].prop };
    const { body, rest } = droneFrame(options, at, "Dron");
    const runtime = await getManifoldRuntime();
    const one = (shape: WorkplaneShape) => targetsToManifoldSolid(runtime, [{ ...shape, hole: false }], [])!;
    // Como en el editor: primero el hueco de la bandeja y después lo demás.
    let whole = one(body).subtract(one(rest[0]!));
    for (const shape of rest.slice(1).filter((entry) => !entry.hole)) whole = whole.add(one(shape));
    for (const shape of rest.slice(1).filter((entry) => entry.hole)) whole = whole.subtract(one(shape));
    expect(whole.decompose()).toHaveLength(1);
    expect(droneSpan(options)).toBeGreaterThanOrEqual(options.propMm + 5);
    const real = (whole.volume() / 1000) * 1.24;
    expect(Math.abs(droneBudget(options).frameG - real)).toBeLessThan(1.5);
  });
  it("avisa cuando el empuje no llega", () => {
    expect(droneBudget(DRONE_DEFAULTS).tone).toBe("ok");
    expect(droneBudget({ ...DRONE_DEFAULTS, thrustG: 12 }).tone).toBe("bad");
  });
});

describe("coche de CO₂", () => {
  it.each([195, 200, 210])("%s mm: cumple las medidas y es una pieza", async (lengthMm) => {
    const options = { ...CAR_DEFAULTS, lengthMm };
    expect(Object.values(carChecks(options)).every((check) => check.ok)).toBe(true);
    const { body, holes } = await co2Car(options, at, "Coche");
    const { whole, pieces, box } = await measure([body], holes);
    expect(pieces).toBe(1);
    expect(box.max[0] - box.min[0]).toBeCloseTo(lengthMm, 1);
    expect(box.min[1]).toBeGreaterThanOrEqual(1.9);
    const runtime = await getManifoldRuntime();
    const probe = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
      whole.intersect(runtime.Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0])).volume();
    const layout = carLayout(options);
    // Carga virtual (60 × 40 × 24) maciza entre los ejes.
    const middle = (layout.podFrom + layout.podTo) / 2;
    expect(probe(middle - 30, middle + 30, 11, 27, -20, 20)).toBeCloseTo(60 * 16 * 40, -1);
    // Nada delante, detrás ni encima de las ruedas (de 16 mm hacia fuera, hasta 65 mm de alto).
    const wheel = options.wheelMm / 2;
    for (const [axle, back] of [[layout.frontAxle, CAR_RULES.behindFront], [layout.rearAxle, 1]] as const) for (const side of [[16, 40], [-40, -16]] as const) {
      expect(probe(axle - wheel - 1, axle + wheel + back, 0, 65, side[0], side[1])).toBeLessThan(0.01);
    }
    // Pared de 3 mm alrededor de la cámara.
    const y = 32, length = options.chamberMm - 1;
    const ring = runtime.Manifold.cylinder(length, 12.6, 12.6, 64).subtract(runtime.Manifold.cylinder(length, 9.7, 9.7, 64)).rotate([0, 90, 0]).translate([layout.rear - length, y, 0]);
    expect(whole.intersect(ring).volume() / ring.volume()).toBeGreaterThan(0.985);
  });
  it("dice qué no cumple un coche corto", () => expect(carChecks({ ...CAR_DEFAULTS, lengthMm: 175 }).cargo.ok).toBe(false));
});

describe("bricks", () => {
  it.each(BRICK_KINDS)("%s", (kind) => {
    const made = brickPart({ ...BRICK_OPTION_DEFAULTS, kind, width: kind === "beam" ? 1 : 2 }, at, "Pieza");
    expect(made.kind).toBe("brick");
    expect(made.width * made.depth * made.height).toBeGreaterThan(100);
  });
  it.each(["su", "inch"] as const)("%s: barras, placas y ángulos de una pieza", async (system) => {
    for (const kind of PERFORATED_KINDS) {
      const { body, rest } = perforatedPart(system, { ...PERFORATED_DEFAULTS, kind, width: 3 }, at, "Pieza");
      const { pieces, box } = await measure([body, ...rest.filter((shape) => !shape.hole)], rest.filter((shape) => shape.hole));
      expect(pieces).toBe(1);
      expect(box.max[0] - box.min[0]).toBeCloseTo(5 * (system === "su" ? 12.5 : 12.7), 2);
    }
  });
});

describe("sitio libre", () => {
  it("con la cama llena, la pieza va al lado y no encima", () => {
    const taken = brickPart(BRICK_OPTION_DEFAULTS, at, "Pieza");
    const full = { ...taken, width: 190, depth: 190 };
    const spot = freeSpot({ width: 200, depth: 60 }, [full], at);
    expect(spot.x - 100).toBeGreaterThan(95);
    expect(freeSpot({ width: 210, depth: 60 }, [], at)).toEqual(at);
  });
});

describe("organizador de cajón", () => {
  it.each([[300, 200, 60, 3, 2], [420, 380, 80, 4, 3], [90, 60, 30, 1, 1]])("%s × %s × %s mm, %s × %s cajas", async (widthMm, depthMm, heightMm, across, deep) => {
    const options = { ...DRAWER_DEFAULTS, widthMm, depthMm, heightMm, across, deep };
    const boxes = drawerBoxes(options, at, "Caja de cajón");
    expect(boxes).toHaveLength(across * deep);
    const { pieces, box, volume } = await measure(boxes.map((entry) => entry.body), boxes.map((entry) => entry.cavity));
    // Sueltas entre sí, dentro del cajón y sin sobresalir.
    expect(pieces).toBe(across * deep);
    expect(box.max[0] - box.min[0]).toBeCloseTo(widthMm - 2, 2);
    expect(box.max[2] - box.min[2]).toBeCloseTo(depthMm - 2, 2);
    expect(box.max[1]).toBeCloseTo(heightMm - 2, 2);
    const { width, depth, height } = drawerBox(options);
    const each = width * depth * height - (width - 3.2) * (depth - 3.2) * (height - 1.6);
    expect(volume).toBeCloseTo(each * across * deep, -1);
  });
  it("avisa de cajas muy grandes o muy pequeñas", () => {
    expect(drawerBox({ ...DRAWER_DEFAULTS, across: 1 }).tooLarge).toBe(true);
    expect(drawerBox({ ...DRAWER_DEFAULTS, widthMm: 60, across: 6 }).tooSmall).toBe(true);
  });
});
