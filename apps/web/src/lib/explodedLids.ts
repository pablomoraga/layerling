/** [mis-mejoras] Para la vista explosionada: las tapas, que se hacen al lado del cuerpo para imprimirlas, en su sitio. */
import * as THREE from "three";
import { isBoxOfLid, lidTargets } from "@/lib/closedLid";
import { lidBodyUp, lidClosedOnBox } from "@/lib/lidGroup";
import { lidForShapes, normalizeLidOptions } from "@/lib/lidTool";
import { quaternionForShape, rotationPatchFromQuaternion } from "@/lib/geometryRotation";
import type { WorkplaneShape } from "@/types/layerling";

const about = (centre: THREE.Vector3, turn: THREE.Quaternion) =>
  new THREE.Matrix4().makeTranslation(centre).multiply(new THREE.Matrix4().makeRotationFromQuaternion(turn)).multiply(new THREE.Matrix4().makeTranslation(centre.clone().negate()));
const sizes = (shape: WorkplaneShape) => [shape.width, shape.height, shape.depth].map((value) => Number(value) || 0);

/** El giro que pone hacia arriba el extremo del cuerpo para el que se hizo la tapa. */
function endUp(lid: WorkplaneShape, body: WorkplaneShape) {
  const [x, y, z] = lid.lidFor!.up ?? lidBodyUp(body);
  const end = new THREE.Vector3(body.mirrorX ? -x : x, body.mirrorY ? -y : y, body.mirrorZ ? -z : z).applyQuaternion(quaternionForShape(body)).normalize();
  return new THREE.Quaternion().setFromUnitVectors(end, new THREE.Vector3(0, 1, 0));
}

/** La tapa cerrada sobre su cuerpo, o null si no se sabe dónde va (cambiada después, o de un tipo que no lo dice). */
async function closedLid(lid: WorkplaneShape, body: WorkplaneShape): Promise<WorkplaneShape | null> {
  // El extremo del cuerpo para el que se hizo, puesto hacia arriba, como hace la comprobación de holguras (closedLid.ts).
  const own = quaternionForShape(body);
  const turn = endUp(lid, body);
  const made = await lidForShapes(lidTargets({ ...body, ...rotationPatchFromQuaternion(turn.clone().multiply(own)) }), normalizeLidOptions(lid.lidFor!.options));
  if (!made.lid || !made.closed || sizes(made.lid).some((size, index) => Math.abs(size - sizes(lid)[index]!) > 0.5)) return null;
  const centre = new THREE.Vector3(body.x, (body.elevation ?? 0) + body.height / 2, body.z);
  const move = about(centre, turn.clone().invert()).multiply(new THREE.Matrix4().fromArray([...made.closed]));
  const { x: left, z: front, elevation, rotation, rotationX, rotationZ } = made.lid;
  return lidClosedOnBox({ ...lid, x: left, z: front, elevation, rotation, rotationX, rotationZ }, move.toArray());
}

/** De qué cuerpo es la tapa. Al taladrarla (los cordones del paracaídas) el dato queda en la pieza de dentro. */
const linkOf = (shape: WorkplaneShape): WorkplaneShape["lidFor"] => shape.lidFor ?? (shape.groupOperation === "bundle" ? undefined : shape.groupedShapes?.map(linkOf).find(Boolean));
const holdsBody = (shape: WorkplaneShape, lid: WorkplaneShape): boolean => isBoxOfLid(shape, lid) || Boolean(shape.groupedShapes?.some((child) => holdsBody(child, lid)));

/** Las mismas piezas, con cada tapa suelta en su sitio cuando se sabe cuál es. */
export async function withLidsInPlace(parts: readonly WorkplaneShape[]): Promise<WorkplaneShape[]> {
  const placed: WorkplaneShape[] = [];
  for (const part of parts) {
    const link = linkOf(part);
    const lid = link ? { ...part, lidFor: link } : part;
    const body = link ? parts.find((other) => other !== part && holdsBody(other, lid)) : undefined;
    let closed: WorkplaneShape | null = null;
    if (body) {
      try {
        closed = await closedLid(lid, body);
      } catch {
        // Se queda donde está: la vista sigue sirviendo para lo demás.
      }
    }
    placed.push(closed ? { ...closed, lidFor: part.lidFor } : part);
  }
  return placed;
}
