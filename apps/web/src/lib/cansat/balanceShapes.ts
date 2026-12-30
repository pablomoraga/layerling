/** [mis-mejoras] Lo que pesa en el diseño y dónde está, para el centro de gravedad (balance.ts). */
import type { CanStand, Load, Point } from "@/lib/cansat/balance";
import { cansatMark, isLooseLid } from "@/lib/cansat/cansatParts";
import { meshAabb } from "@/lib/editorMeshCore";
import { hasOwnMass, ownMassG } from "@/lib/electronics/keyestudioBoards";
import type { WorkplaneShape } from "@/types/layerling";

const holdsCan = (shape: WorkplaneShape): boolean => shape.cansatRole === "can" || Boolean(shape.groupedShapes?.some(holdsCan));

export function canStand(shapes: readonly WorkplaneShape[]): CanStand | null {
  const can = shapes.find((shape) => !shape.hidden && holdsCan(shape));
  if (!can) return null;
  const box = meshAabb(can);
  return { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2, bottom: box.minY, top: box.maxY, radius: (box.maxX - box.minX) / 2 };
}

/**
 * The printed bodies, with the lids that lie beside the can counted closed on it, and the parts with a mass of their
 * own (boards, batteries). A lid turned over on the plate is thin: it is taken at the end of the can it closes.
 */
export function cansatLoads(shapes: readonly WorkplaneShape[], printed: readonly Load[], can: CanStand): { loads: Load[]; ownG: number } {
  // Another body's lid (the closure's test ring) does not close the can.
  const others = new Set(shapes.filter((shape) => !holdsCan(shape)).map((shape) => shape.id));
  const lids = shapes.filter((shape) => !shape.hidden && isLooseLid(shape) && !others.has(shape.lidFor?.body ?? "")).map((shape) => ({ box: meshAabb(shape), bottom: (shape.lidFor?.up?.[1] ?? 1) < 0 }));
  const loads: Load[] = printed.map((load) => {
    const [x, y, z] = load.at;
    const lid = lids.find(({ box }) => x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY && z >= box.minZ && z <= box.maxZ);
    return lid ? { ...load, at: [can.x, lid.bottom ? can.bottom : can.top, can.z] } : load;
  });
  let ownG = 0;
  for (const shape of shapes) {
    if (shape.hidden || shape.hole || !hasOwnMass(shape)) continue;
    const grams = ownMassG(shape);
    if (!(grams > 0)) continue;
    const box = meshAabb(shape);
    const at: Point = [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2, (box.minZ + box.maxZ) / 2];
    ownG += grams;
    loads.push({ name: shape.name, grams, at });
  }
  return { loads, ownG };
}

/** Three thin rods that cross at the point and come out of the can on every side: guides, never printed. */
export function centreMarks([x, y, z]: Point, name: string): WorkplaneShape[] {
  const long = 100;
  return [
    cansatMark({ x, z, elevation: y - 0.5 }, { width: long, depth: 1, height: 1 }, name),
    cansatMark({ x, z, elevation: y - 0.5 }, { width: 1, depth: long, height: 1 }, name),
    cansatMark({ x, z, elevation: Math.max(0, y - 90) }, { width: 1, depth: 1, height: 180 }, name),
  ];
}
