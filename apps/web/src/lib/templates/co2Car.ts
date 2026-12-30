/**
 * [mis-mejoras] Coche de CO₂ para la competición escolar STEM Racing (antes F1 in Schools). Forma propia: una base que
 * cumple las medidas y que cada equipo rediseña. Medidas del «2025 Australian Technical Regulations, 3D Printed Class»
 * (Re-Engineering Australia, junio de 2025), porque es el reglamento publicado para coches impresos enteros; cada país
 * tiene el suyo. Las ruedas, los ejes y el cartucho no se imprimen. x: de delante a atrás. Medidas en mm.
 */
import { getManifoldRuntime } from "@/lib/editorMeshCore";
import { freeManifold } from "@/lib/manifoldHandle";
import type { ManifoldSolid } from "@/lib/manifoldSplit";
import { splitShapeFromWorldPositions } from "@/lib/modelSplit";
import { solid } from "@/lib/templates/solids";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import type { WorkplaneShape } from "@/types/layerling";

export type CarOptions = { lengthMm: number; wheelMm: number; axleMm: number; chamberMm: number };
export const CAR_DEFAULTS: CarOptions = { lengthMm: 200, wheelMm: 30, axleMm: 3.2, chamberMm: 50 };

/** Lo que pide el reglamento (artículos T3, T5, T7, T8, T10 y T11). */
export const CAR_RULES = { length: [170, 210], pod: [30, 15], podWidth: 40, cargo: 60, chord: 15, span: 34, wing: [3.5, 9], behindFront: 15, guides: 120, guideHole: 3, chamber: 19, chamberDepth: [45, 60], chamberLow: 22, wall: 3 } as const;

const CHORD = 16, WING = 4, WHEEL_GAP = 2, POD_GAP = 16, UNDER = 10, POD_WIDTH = 62, POD_TOP = 36, NOSE = 16, REAR_WIDTH = 27, GUIDE = 5;
const CHAMBER_Y = CAR_RULES.chamberLow + CAR_RULES.chamber / 2 + 0.5;

export function carLayout(o: CarOptions) {
  const front = -o.lengthMm / 2, rear = o.lengthMm / 2, wheel = o.wheelMm / 2;
  const frontAxle = front + CHORD + WHEEL_GAP + wheel, rearAxle = rear - CHORD - WHEEL_GAP - wheel;
  const podFrom = frontAxle + wheel + POD_GAP, podTo = rearAxle - wheel - POD_GAP;
  return { front, rear, frontAxle, rearAxle, podFrom, podTo, pod: podTo - podFrom, guideFront: front + CHORD + 2, guideRear: rearAxle - GUIDE / 2, axleY: wheel };
}

export function carChecks(o: CarOptions) {
  const at = carLayout(o);
  const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;
  return {
    length: { ok: within(o.lengthMm, CAR_RULES.length), value: o.lengthMm },
    cargo: { ok: at.pod >= CAR_RULES.cargo, value: at.pod },
    guides: { ok: at.guideRear - (at.guideFront + GUIDE) >= CAR_RULES.guides, value: at.guideRear - (at.guideFront + GUIDE) },
    chamber: { ok: within(o.chamberMm, CAR_RULES.chamberDepth), value: o.chamberMm },
    axle: { ok: o.axleMm >= 3 && at.axleY - (o.axleMm + 0.4) / 2 >= UNDER + 2.5, value: at.axleY },
  };
}

export async function co2Car(o: CarOptions, spot: { x: number; z: number }, name: string): Promise<{ body: WorkplaneShape; holes: WorkplaneShape[] }> {
  const at = carLayout(o);
  const created: { delete?: () => void }[] = [];
  const keep = <T extends { delete?: () => void }>(value: T) => {
    created.push(value);
    return value;
  };
  try {
    const runtime = await getManifoldRuntime();
    const box = (x0: number, x1: number, y0: number, y1: number, width: number) =>
      keep(keep(runtime.Manifold.cube([x1 - x0, y1 - y0, width], true)).translate([spot.x + (x0 + x1) / 2, (y0 + y1) / 2, spot.z]));
    const barrel = (x0: number, x1: number, y: number, z: number, radius: number) =>
      keep(keep(keep(runtime.Manifold.cylinder(x1 - x0, radius, radius, 64, true)).rotate([0, 90, 0])).translate([spot.x + (x0 + x1) / 2, y, spot.z + z]));
    const hull = (...solids: ManifoldSolid[]) => keep(runtime.Manifold.hull(solids));
    const { front, rear, podFrom, podTo } = at;
    const podSide = (POD_WIDTH - 12) / 2;
    const parts = [
      // Morro y alerón delantero, todo él por delante del eje.
      hull(box(front, front + 4, 4, 9, NOSE), box(podFrom - 1, podFrom + 1, UNDER, 28, NOSE + 6)),
      hull(barrel(front + 2, front + 2.01, 6, 0, 0.01), box(front, front + CHORD, 4, 4 + WING, POD_WIDTH)),
      // Cuerpo con los pontones, macizo: dentro cabe la carga virtual.
      hull(box(podFrom, podFrom + 0.5, UNDER, 28, POD_WIDTH), ...[-1, 1].map((side) => barrel(podFrom + 8, podTo - 6, POD_TOP - 6, side * podSide, 6)), box(podTo - 0.5, podTo, UNDER, 30, POD_WIDTH)),
      // Cubierta hasta la cámara del cartucho.
      hull(barrel(podFrom + 14, podFrom + 15, 36, 0, 7), barrel(podTo - 4, podTo - 3, 42, 0, 9), box(podTo - 6, podTo, UNDER, 30, REAR_WIDTH)),
      hull(barrel(podTo - 6, rear, CHAMBER_Y, 0, REAR_WIDTH / 2), box(podTo - 6, rear, UNDER, UNDER + 4, 14)),
      // Alerón trasero, todo él por detrás del eje, y sus dos soportes.
      box(rear - CHORD, rear, 54, 54 + WING, POD_WIDTH),
      ...[-1, 1].map((side) => keep(box(rear - CHORD, rear, CHAMBER_Y, 55, 3.2).translate([0, 0, side * 8]))),
      // Guías del hilo, en la línea central.
      ...[at.guideFront, at.guideRear].map((x) => box(x, x + GUIDE, 2, UNDER + 4, 12)),
      // Apoyo del eje delantero en el morro.
      box(at.frontAxle - 5, at.frontAxle + 5, UNDER, at.axleY + 6, NOSE + 10),
    ];
    const whole = keep(runtime.Manifold.union(parts));
    const mesh = whole.getMesh();
    const positions: number[] = [];
    for (const vertex of mesh.triVerts) positions.push(...mesh.vertProperties.subarray(vertex * mesh.numProp, vertex * mesh.numProp + 3));
    const base = solid("box", { ...spot, elevation: 0 }, { width: o.lengthMm, depth: POD_WIDTH, height: 60 }, { name });
    const shape = splitShapeFromWorldPositions(base, positions, base.id, name);
    if (!shape) throw new Error("body");
    const bore = (x: number, y: number, diameter: number, length: number, across: boolean) => solid(
      "cylinder", { x: spot.x + x, z: spot.z, elevation: y - length / 2 }, { width: diameter, depth: diameter, height: length }, { hole: true, ...(across ? { rotationX: 90 } : { rotationZ: 90 }) });
    const holes = [
      bore(rear - o.chamberMm / 2 + 1, CHAMBER_Y, CAR_RULES.chamber, o.chamberMm + 2, false),
      ...[at.frontAxle, at.rearAxle].map((x) => bore(x, at.axleY, o.axleMm + 0.4, POD_WIDTH, true)),
      ...[at.guideFront, at.guideRear].map((x) => bore(x + GUIDE / 2, 7, 4, GUIDE + 8, false)),
    ];
    return { body: canonicalizeShape({ ...shape, hidden: false }), holes };
  } finally {
    new Set(created).forEach(freeManifold);
  }
}
