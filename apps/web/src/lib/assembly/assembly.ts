/**
 * [mis-mejoras] Montar piezas: encajar dos, unir varias en un conjunto y separarlas en orden sobre la cama. El conjunto es
 * el paquete de layerling (groupOperation "bundle"): las piezas van juntas sin fundirse. Cada una recuerda su sitio
 * montada (`assembly.at`) y cómo se imprime (`assembly.print`), para ir y volver.
 */
import { boundsForShapes, getManifoldRuntime } from "@/lib/editorMeshCore";
import { groupedShape, targetsToManifoldSolid } from "@/lib/editorBooleans";
import { withLidsInPlace } from "@/lib/explodedLids";
import { createLocalId } from "@/lib/localIds";
import { freeManifold } from "@/lib/manifoldHandle";
import type { ManifoldSolid } from "@/lib/manifoldSplit";
import { ungroupedParts } from "@/lib/ungroupAllLevels";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import type { WorkplaneShape } from "@/types/layerling";

type Turn = { rotation: number; rotationX: number; rotationZ: number };
export type AssemblyPlace = { set: string; at?: Turn & { x: number; z: number; elevation: number }; print?: Turn };

const turnOf = (shape: WorkplaneShape): Turn => ({ rotation: shape.rotation ?? 0, rotationX: shape.rotationX ?? 0, rotationZ: shape.rotationZ ?? 0 });
const poseOf = (shape: WorkplaneShape) => ({ ...turnOf(shape), x: shape.x, z: shape.z, elevation: shape.elevation ?? 0 });
const size = (shape: WorkplaneShape) => shape.width * shape.depth * shape.height;
/** Lo que se cuenta como choque, en mm³, y lo fino que se busca el apoyo, en mm. */
const TOUCH = 0.05, FINE = 0.005, MOST_PLACES = 12;

export const isAssembly = (shape: WorkplaneShape) => shape.groupOperation === "bundle" && (shape.groupedShapes?.length ?? 0) > 1;

/** Un paquete con las piezas donde están. `before`: cómo estaban antes de montarlas, que es como se imprimen. */
function bundled(parts: readonly WorkplaneShape[], before: readonly WorkplaneShape[], name: string): WorkplaneShape | null {
  const set = createLocalId("assembly");
  const group = groupedShape(parts.map((part, index) => ({ ...part, assembly: { set, print: part.assembly?.print ?? turnOf(before[index]!) } })));
  return group && canonicalizeShape({ ...group, name, groupOperation: "bundle" });
}

/** Cuánto entra `mover` en `fixed`, de arriba abajo, en cada sitio probado: gana donde entra más. */
async function lowered(mover: WorkplaneShape, fixed: WorkplaneShape): Promise<{ shape: WorkplaneShape; depth: number } | null> {
  const created: ManifoldSolid[] = [];
  const keep = (solid: ManifoldSolid) => {
    created.push(solid);
    return solid;
  };
  try {
    const runtime = await getManifoldRuntime();
    const still = targetsToManifoldSolid(runtime, [fixed], created);
    const moving = targetsToManifoldSolid(runtime, [mover], created);
    if (!still || !moving) return null;
    const a = moving.boundingBox(), b = still.boundingBox();
    const centre = (box: typeof a) => ({ x: (box.min[0] + box.max[0]) / 2, z: (box.min[2] + box.max[2]) / 2 });
    const own = centre(a), middle = centre(b);
    // Los centros de los orificios del cuerpo, los más cercanos primero: ahí entran los pasadores.
    const holes = ungroupedParts(fixed).filter((part) => part.hole).map((part) => ({ x: part.x, z: part.z }))
      .sort((p, q) => Math.hypot(p.x - own.x, p.z - own.z) - Math.hypot(q.x - own.x, q.z - own.z));
    const places = [own, middle, ...holes].slice(0, MOST_PLACES);
    const hits = (at: { x: number; z: number }, bottom: number) => {
      const moved = moving.translate([at.x - own.x, bottom - a.min[1], at.z - own.z]);
      const common = moved.intersect(still);
      const volume = common.volume();
      moved.delete();
      common.delete();
      return volume > TOUCH;
    };
    let best: { at: { x: number; z: number }; bottom: number } | null = null;
    const step = Math.max(0.5, (b.max[1] - b.min[1]) / 60);
    for (const at of places) {
      const reach = { x: (a.max[0] - a.min[0]) / 2, z: (a.max[2] - a.min[2]) / 2 };
      // Fuera del cuerpo no se apoya en nada.
      if (at.x - reach.x > b.max[0] || at.x + reach.x < b.min[0] || at.z - reach.z > b.max[2] || at.z + reach.z < b.min[2]) continue;
      let free = b.max[1], blocked: number | null = null;
      while (free > b.min[1] && blocked === null) {
        const next = Math.max(b.min[1], free - step);
        if (hits(at, next)) blocked = next;
        else free = next;
      }
      while (blocked !== null && free - blocked > FINE) {
        const half = (free + blocked) / 2;
        if (hits(at, half)) blocked = half;
        else free = half;
      }
      if (!best || free < best.bottom - 0.05) best = { at, bottom: free };
    }
    if (!best) return null;
    const round = (value: number) => Math.round(value * 1000) / 1000;
    return {
      shape: { ...mover, x: round(mover.x + best.at.x - own.x), z: round(mover.z + best.at.z - own.z), elevation: round((mover.elevation ?? 0) + best.bottom - a.min[1]) },
      depth: b.max[1] - best.bottom,
    };
  } finally {
    new Set(created).forEach(freeManifold);
  }
}

/** Encaja dos piezas y las une. Una tapa va a su cuerpo; si no, la pequeña baja sobre la grande hasta tocar. */
export async function fitTogether(first: WorkplaneShape, second: WorkplaneShape, name: string): Promise<{ group: WorkplaneShape; inside: boolean } | null> {
  const pair = [first, second];
  const placed = await withLidsInPlace(pair);
  if (placed.some((shape, index) => shape !== pair[index])) {
    const group = bundled(placed, pair, name);
    return group && { group, inside: true };
  }
  const [mover, fixed] = size(first) <= size(second) ? [first, second] : [second, first];
  const made = await lowered(mover, fixed);
  const group = made && bundled([fixed, made.shape], [fixed, mover], name);
  return group && { group, inside: made!.depth > 0.3 };
}

/** Las piezas que se separaron juntas de un conjunto, con que una esté elegida. */
export function partsOfSet(shapes: readonly WorkplaneShape[], selected: readonly WorkplaneShape[]): WorkplaneShape[] {
  const set = selected.find((shape) => shape.assembly?.at)?.assembly?.set;
  return set ? shapes.filter((shape) => shape.assembly?.set === set && shape.assembly.at) : [];
}

/** Une las piezas: a su sitio guardado si vienen de un conjunto; si no, las tapas a su cuerpo y el resto donde está. */
export async function mountParts(shapes: readonly WorkplaneShape[], selected: readonly WorkplaneShape[], name: string): Promise<{ group: WorkplaneShape; used: string[] } | null> {
  const known = partsOfSet(shapes, selected);
  if (known.length > 1) {
    const rest = selected.filter((shape) => !known.includes(shape));
    const parts = [...known.map((part) => ({ ...part, ...part.assembly!.at! })), ...rest];
    const group = bundled(parts, [...known, ...rest], name);
    return group && { group, used: [...known, ...rest].map((shape) => shape.id) };
  }
  const group = selected.length > 1 ? bundled(await withLidsInPlace(selected), selected, name) : null;
  return group && { group, used: selected.map((shape) => shape.id) };
}

/** Las piezas sueltas y apoyadas en la cama, en filas de mayor a menor, con el conjunto en el centro. */
export function separateParts(group: WorkplaneShape, rowWidth: number, gap = 6): WorkplaneShape[] {
  const set = createLocalId("assembly");
  const parts = ungroupedParts(group).map((part) => {
    const loose = { ...part, ...(part.assembly?.print ?? {}), assembly: { set, at: poseOf(part), print: part.assembly?.print ?? turnOf(part) } };
    const box = boundsForShapes([loose]);
    return { loose, box, width: box.maxX - box.minX, depth: box.maxZ - box.minZ };
  }).sort((a, b) => b.width * b.depth - a.width * a.depth);
  const rows: { items: typeof parts; width: number; depth: number }[] = [];
  for (const part of parts) {
    const row = rows.at(-1);
    if (row && row.width + gap + part.width <= rowWidth) {
      row.items.push(part);
      row.width += gap + part.width;
      row.depth = Math.max(row.depth, part.depth);
    } else rows.push({ items: [part], width: part.width, depth: part.depth });
  }
  let front = group.z - (rows.reduce((sum, row) => sum + row.depth, 0) + gap * (rows.length - 1)) / 2;
  return rows.flatMap((row) => {
    let left = group.x - row.width / 2;
    const middle = front + row.depth / 2;
    front += row.depth + gap;
    return row.items.map(({ loose, box, width }) => {
      const moved = canonicalizeShape({
        ...loose, x: loose.x + left - box.minX, z: loose.z + middle - (box.minZ + box.maxZ) / 2, elevation: (loose.elevation ?? 0) - box.minY,
      });
      left += width + gap;
      return moved;
    });
  });
}
