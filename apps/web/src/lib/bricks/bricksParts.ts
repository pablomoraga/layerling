/**
 * [mis-mejoras] Piezas de construcción con unas pocas medidas, en tres sistemas:
 * - bricks: la pieza brick de layerling (lib/brick.ts), compatible con los ladrillos de tetones habituales.
 * - unidad 12,5 mm: según el estándar abierto STEMFIE (stemfie.org/standard: 1 SU = 12,5 mm, orificio de 7,0 mm). Diseñar
 *   piezas con el estándar es libre; no se usan sus archivos ni su marca más que para decir con qué son compatibles.
 * - media pulgada: tiras y placas de agujeros cada 12,7 mm, como las de los juegos metálicos clásicos.
 */
import { solid, type At } from "@/lib/templates/solids";
import { makeShapeFromAsset, toolbarShapeAssets } from "@/lib/shapeCatalog";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import type { BrickType } from "@/lib/brick";
import type { WorkplaneShape } from "@/types/layerling";

export const BRICK_SYSTEMS = ["brick", "su", "inch"] as const;
export type BrickSystem = (typeof BRICK_SYSTEMS)[number];
export const BRICK_KINDS = ["block", "plate", "tile", "slope", "round", "pinHole", "arch", "beam"] as const;
export type BrickKind = (typeof BRICK_KINDS)[number];
export type BrickOptions = { kind: BrickKind; length: number; width: number; plates: number; play: number };
export const BRICK_OPTION_DEFAULTS: BrickOptions = { kind: "block", length: 4, width: 2, plates: 3, play: 0 };

const FIXED: Record<BrickKind, { type: BrickType; studs: "all" | "none"; plates?: number }> = {
  block: { type: "block", studs: "all" }, plate: { type: "block", studs: "all", plates: 1 }, tile: { type: "block", studs: "none", plates: 1 },
  slope: { type: "slope", studs: "all", plates: 3 }, round: { type: "round", studs: "all" }, pinHole: { type: "pinHole", studs: "all", plates: 3 },
  arch: { type: "arch", studs: "all" }, beam: { type: "beam", studs: "none", plates: 3 },
};
export const brickHeightChosen = (kind: BrickKind) => FIXED[kind].plates === undefined;

export function brickPart(o: BrickOptions, at: { x: number; z: number }, name: string): WorkplaneShape {
  const asset = toolbarShapeAssets.find((entry) => entry.id === "brick")!;
  const { type, studs, plates } = FIXED[o.kind];
  return canonicalizeShape({
    ...makeShapeFromAsset(asset, { ...at, elevation: 0 }, { brickType: type, brickLength: o.length, brickWidth: o.width, brickPlates: plates ?? o.plates, brickStuds: studs, brickPlay: o.play }),
    name,
  });
}

export const PERFORATED_KINDS = ["beam", "plate", "angle"] as const;
export type PerforatedKind = (typeof PERFORATED_KINDS)[number];
export type PerforatedOptions = { kind: PerforatedKind; length: number; width: number; thicknessMm: number; playMm: number };
/** Paso entre orificios, diámetro del orificio y grosor de partida. El de 12,7 mm lleva tornillos de 4 mm. */
export const PERFORATED = { su: { pitch: 12.5, hole: 7, thickness: 12.5, plate: 3.125 }, inch: { pitch: 12.7, hole: 4.1, thickness: 3, plate: 3 } } as const;
export const PERFORATED_DEFAULTS: PerforatedOptions = { kind: "beam", length: 5, width: 3, thicknessMm: 3.125, playMm: 0 };

/** La pieza y sus orificios. Las barras de 12,5 mm son cuadradas y llevan orificios por las dos caras. */
export function perforatedPart(system: "su" | "inch", o: PerforatedOptions, at: { x: number; z: number }, name: string) {
  const { pitch, hole, thickness } = PERFORATED[system];
  const bore = hole + o.playMm;
  const square = system === "su" && o.kind === "beam";
  const height = square ? thickness : o.thicknessMm;
  const width = o.kind === "plate" ? o.width : 1;
  const on = (x: number, z: number, elevation: number): At => ({ x: at.x + x, z: at.z + z, elevation });
  const place = (index: number, count: number) => (index - (count - 1) / 2) * pitch;
  const across = Array.from({ length: o.length }, (_, index) => place(index, o.length));
  const body = solid("box", on(0, 0, 0), { width: o.length * pitch, depth: width * pitch, height }, { name });
  const rest: WorkplaneShape[] = [];
  const drill = (x: number, z: number) => rest.push(solid("cylinder", on(x, z, -1), { width: bore, depth: bore, height: height + 2 }, { hole: true }));
  const side = (x: number, z: number, y: number, long: number) => rest.push(solid("cylinder", on(x, z, y - long / 2), { width: bore, depth: bore, height: long }, { hole: true, rotationX: 90 }));
  if (o.kind === "angle") {
    // El ala de pie arranca del borde trasero; la tumbada crece su grosor para que los orificios queden a un paso entero.
    rest.push(solid("box", on(0, -pitch / 2 - height / 2, 0), { width: o.length * pitch, depth: height, height: height + pitch }));
    for (const x of across) side(x, -pitch / 2 - height / 2, height + pitch / 2, height + 4);
  }
  for (const x of across) for (let row = 0; row < width; row += 1) drill(x, place(row, width));
  if (square) for (const x of across) side(x, 0, height / 2, pitch + 2);
  return { body, rest };
}
