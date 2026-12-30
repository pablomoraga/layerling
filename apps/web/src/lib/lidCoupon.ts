/** [mis-mejoras] Pieza de prueba de una tapa: el borde del cuerpo y la tapa aligerada, con las mismas medidas y holgura. */
import * as THREE from "three";
import { targetsToManifoldSolid } from "@/lib/editorBooleans";
import { getManifoldRuntime } from "@/lib/editorMeshCore";
import { quaternionForShape } from "@/lib/geometryRotation";
import { lidBodyUp } from "@/lib/lidGroup";
import { createLocalId } from "@/lib/localIds";
import { freeManifold } from "@/lib/manifoldHandle";
import type { ManifoldSolid } from "@/lib/manifoldSplit";
import { splitShapeFromWorldPositions } from "@/lib/modelSplit";
import { freeSpot } from "@/lib/templates/designTemplates";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import type { WorkplaneShape } from "@/types/layerling";

export const LID_COUPON_EVENT = "trazocube:lid-coupon";
export const askLidCoupon = () => window.dispatchEvent(new Event(LID_COUPON_EVENT));

const ES = {
  command: "Pieza de prueba de la tapa", hint: "Solo el borde y la tapa aligerada, para probar el cierre sin imprimir la pieza entera", rim: "Prueba: borde", lid: "Prueba: tapa",
  done: "Pieza de prueba lista: imprime solo estas dos piezas. Si aprieta demasiado, sube la holgura de la tapa; si baila, bájala.",
  choose: "Selecciona primero una tapa.", failed: "No se ha podido crear la pieza de prueba: el cuerpo de esta tapa ya no está o no es una pieza cerrada.",
};
const EN: typeof ES = {
  command: "Lid test piece", hint: "Only the rim and a lighter lid, to try the closure without printing the whole part", rim: "Test: rim", lid: "Test: lid",
  done: "Test piece ready: print only these two parts. Too tight: raise the lid's gap. Too loose: lower it.",
  choose: "Select a lid first.", failed: "The test piece could not be made: this lid's body is gone or is not a closed part.",
};
export const lidCouponText = (language: string) => (language === "es" ? ES : EN);

const linkOf = (shape: WorkplaneShape): WorkplaneShape["lidFor"] => shape.lidFor ?? shape.groupedShapes?.map(linkOf).find(Boolean);

/** La tapa elegida y su cuerpo: vale seleccionar cualquiera de los dos, o nada si solo hay una tapa. */
export function chosenLid(shapes: readonly WorkplaneShape[], selected: readonly string[]) {
  const lids = shapes.flatMap((lid) => {
    const link = linkOf(lid);
    const body = link && shapes.find((shape) => shape.id === link.body && shape.id !== lid.id);
    return link && body ? [{ lid, body, link }] : [];
  });
  return lids.find(({ lid }) => selected.includes(lid.id)) ?? lids.find(({ body }) => selected.includes(body.id)) ?? (lids.length === 1 ? lids[0]! : null);
}

function positionsOf(solid: ManifoldSolid): number[] {
  const mesh = solid.getMesh();
  const out: number[] = [];
  for (const vertex of mesh.triVerts) out.push(...mesh.vertProperties.subarray(vertex * mesh.numProp, vertex * mesh.numProp + 3));
  return out;
}

export async function lidCoupon({ lid, body, link }: NonNullable<ReturnType<typeof chosenLid>>, shapes: readonly WorkplaneShape[], at: { x: number; z: number }, language: string): Promise<WorkplaneShape[] | null> {
  const text = lidCouponText(language);
  const created: ManifoldSolid[] = [];
  const keep = (solid: ManifoldSolid) => {
    created.push(solid);
    return solid;
  };
  try {
    const runtime = await getManifoldRuntime();
    const whole = targetsToManifoldSolid(runtime, [body], created);
    // Sin su giro, la tapa queda como se imprime (lidGroup.ts lidClosedOnBox).
    const flat = targetsToManifoldSolid(runtime, [{ ...lid, rotation: 0, rotationX: 0, rotationZ: 0 }], created);
    if (!whole || !flat) return null;
    const [x, y, z] = link!.up ?? lidBodyUp(body);
    const up = new THREE.Vector3(body.mirrorX ? -x : x, body.mirrorY ? -y : y, body.mirrorZ ? -z : z).applyQuaternion(quaternionForShape(body)).normalize();
    const turn = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0)));
    const standing = keep(whole.transform(turn.toArray() as Parameters<ManifoldSolid["transform"]>[0]));
    const reach = standing.boundingBox();
    const lidBox = flat.boundingBox();
    const height = Math.min(reach.max[1] - reach.min[1], lidBox.max[1] - lidBox.min[1] + 3);
    const slab = keep(keep(runtime.Manifold.cube([reach.max[0] - reach.min[0] + 2, height + 1, reach.max[2] - reach.min[2] + 2], true))
      .translate([(reach.min[0] + reach.max[0]) / 2, reach.max[1] - height + (height + 1) / 2, (reach.min[2] + reach.max[2]) / 2]));
    const rim = keep(standing.intersect(slab));
    // El centro de la tapa no toca el cuerpo: se abre para gastar menos plástico y tiempo.
    const small = Math.min(lidBox.max[0] - lidBox.min[0], lidBox.max[2] - lidBox.min[2]);
    const middle = [(lidBox.min[0] + lidBox.max[0]) / 2, (lidBox.min[1] + lidBox.max[1]) / 2, (lidBox.min[2] + lidBox.max[2]) / 2] as [number, number, number];
    const light = small < 30 ? flat : keep(flat.subtract(keep(keep(keep(runtime.Manifold.cylinder(200, small * 0.3, small * 0.3, 64, true)).rotate([90, 0, 0])).translate(middle))));
    const made: WorkplaneShape[] = [];
    for (const [solid, source, name] of [[rim, body, text.rim], [light, lid, text.lid]] as const) {
      const shape = splitShapeFromWorldPositions(source, positionsOf(solid), createLocalId("lid-coupon"), name);
      if (!shape) return null;
      const standingShape = canonicalizeShape({ ...shape, hidden: false, hole: false });
      made.push({ ...standingShape, elevation: 0, ...freeSpot(standingShape, [...shapes, ...made], at) });
    }
    return made;
  } finally {
    new Set(created).forEach(freeManifold);
  }
}
