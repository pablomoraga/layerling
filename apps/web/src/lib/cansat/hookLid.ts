/**
 * [mis-mejoras] Tapa con ganchos a presión para una lata redonda (los de la herramienta Tapa piden una pared recta).
 * Parte de la tapa «Por dentro» y le deja cuatro patas flexibles con un diente; la lata recibe cuatro ventanas donde
 * entran. Todo queda dentro del diámetro de la lata, y se abre empujando los dientes desde fuera.
 */
import { targetsToManifoldSolid } from "@/lib/editorBooleans";
import { getManifoldRuntime } from "@/lib/editorMeshCore";
import { freeManifold } from "@/lib/manifoldHandle";
import type { ManifoldSolid } from "@/lib/manifoldSplit";
import { splitShapeFromWorldPositions } from "@/lib/modelSplit";
import { libraryShapeAssets, makeShapeFromAsset } from "@/lib/shapeCatalog";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import type { WorkplaneShape } from "@/types/layerling";

/** Largo de las patas, lo que queda del labio que centra la tapa, ancho de la pata y del diente, y ranura a cada lado (mm). */
export const HOOKS = { arm: 14, lip: 4, width: 10, tooth: 8, slot: 1, reach: 1.1, face: 1.2, lead: 3 } as const;
const ANGLES = [45, 135, 225, 315] as const;

export type HookedLid = { lid: WorkplaneShape; windows: WorkplaneShape[] };

/** `end`: el extremo de la lata que cierra. "wall": ahí la pared no es recta o no es maciza, y los dientes no agarrarían. */
export async function hookedLid(lid: WorkplaneShape, can: WorkplaneShape, end: "top" | "bottom"): Promise<HookedLid | "wall"> {
  const thickness = Number(lid.lidFor?.options.thickness) || 2;
  const created: ManifoldSolid[] = [];
  const keep = (solid: ManifoldSolid) => {
    created.push(solid);
    return solid;
  };
  try {
    const runtime = await getManifoldRuntime();
    const solid = targetsToManifoldSolid(runtime, [lid], created);
    const body = targetsToManifoldSolid(runtime, [can], created);
    if (!solid || !body) return "wall";
    const box = solid.boundingBox();
    const [cx, cz] = [(box.min[0] + box.max[0]) / 2, (box.min[2] + box.max[2]) / 2];
    const inner = box.min[1] + thickness;
    const outside = (box.max[0] - box.min[0]) / 2;
    const slab = (low: number, high: number) => keep(keep(runtime.Manifold.cube([4 * outside, high - low, 4 * outside], true)).translate([cx, (low + high) / 2, cz]));
    const lip = keep(solid.intersect(slab(inner + 1, inner + 2))).boundingBox();
    const radius = (lip.max[0] - lip.min[0]) / 2;
    // Un sólido de revolución con el perfil (radio, altura) dado, de pie en (x, z) desde la altura y.
    const turned = (profile: [number, number][], x: number, y: number, z: number, flip = false) => {
      const section = new runtime.CrossSection([profile], "NonZero");
      try {
        const upright = keep(keep(section.revolve(96)).rotate([flip ? 90 : -90, 0, 0]));
        return keep(upright.translate([x, y, z]));
      } finally {
        freeManifold(section);
      }
    };
    const spokes = (width: number, low: number, high: number) => ANGLES.map((angle) =>
      keep(keep(keep(runtime.Manifold.cube([outside, high - low, width], true)).translate([outside / 2 + 4, 0, 0])).rotate([0, angle, 0]).translate([cx, (low + high) / 2, cz])));
    const union = (solids: ManifoldSolid[]) => keep(runtime.Manifold.union(solids));
    const tip = inner + HOOKS.arm;
    // La pared de la lata manda en lo que sale el diente: nunca asoma por fuera.
    const gap = Number(lid.lidFor?.options.gap) || 0.2;
    const canRadius = Math.min(can.width, can.depth) / 2;
    const reach = Math.min(HOOKS.reach, canRadius - radius - gap - 0.2);
    if (reach < 0.5) return "wall";
    const out = radius + gap + reach;
    const low = HOOKS.arm - HOOKS.lead - HOOKS.face;
    const tooth: [number, number][] = [[radius - 0.8, low], [radius, low], [out, low + 0.3], [out, low + HOOKS.face], [radius, HOOKS.arm], [radius - 0.8, HOOKS.arm]];
    // ¿Hay pared maciza donde muerden? El mismo diente, puesto en la lata, tiene que quedar dentro de ella.
    const rim = end === "top" ? can.elevation! + can.height : can.elevation!;
    const down = end === "top" ? -1 : 1;
    const bite: [number, number][] = [[radius + gap + 0.1, low - 2], [out, low - 2], [out, low + HOOKS.face], [radius + gap + 0.1, low + HOOKS.face]];
    const straight = keep(turned(bite, can.x, rim, can.z, end === "top"));
    if (keep(straight.intersect(body)).volume() < straight.volume() * 0.85) return "wall";
    const fingers = union(spokes(HOOKS.width, inner, tip + 1));
    const beside = union(spokes(HOOKS.width + 2 * HOOKS.slot, inner, tip + 1));
    const plate = keep(solid.intersect(slab(box.min[1] - 1, inner)));
    const ring = keep(solid.intersect(slab(inner, tip + 1)));
    const centring = keep(keep(ring.intersect(slab(inner, inner + HOOKS.lip))).subtract(beside));
    const arms = keep(ring.intersect(fingers));
    const teeth = keep(turned(tooth, cx, inner, cz).intersect(union(spokes(HOOKS.tooth, inner, tip + 1))));
    const whole = union([plate, centring, arms, teeth]);
    const mesh = whole.getMesh();
    const positions: number[] = [];
    for (const vertex of mesh.triVerts) positions.push(...mesh.vertProperties.subarray(vertex * mesh.numProp, vertex * mesh.numProp + 3));
    const shape = splitShapeFromWorldPositions(lid, positions, lid.id, lid.name);
    if (!shape) return "wall";
    const box3 = libraryShapeAssets.find((entry) => entry.id === "box")!;
    const height = HOOKS.face + HOOKS.lead + 0.6;
    const middle = rim + down * (low - 0.3 + height / 2);
    const windows = ANGLES.map((angle) => {
      const turn = (angle * Math.PI) / 180;
      const far = canRadius;
      return canonicalizeShape({
        ...makeShapeFromAsset(box3, { x: can.x + Math.cos(turn) * far, z: can.z - Math.sin(turn) * far, elevation: middle - height / 2 }),
        // Hasta un poco dentro de la boca, para que atraviese la pared y nada más.
        width: 2 * (canRadius - radius) + 1, depth: HOOKS.tooth + 1, height, rotation: angle, hole: true,
      });
    });
    return { lid: canonicalizeShape({ ...shape, lidFor: lid.lidFor, hidden: false }), windows };
  } finally {
    new Set(created).forEach(freeManifold);
  }
}
