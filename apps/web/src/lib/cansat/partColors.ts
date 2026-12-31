/**
 * [mis-mejoras] Cada parte del CanSat sale de un color distinto, para ver qué es cada cosa en la zona de trabajo.
 * Tonos de la paleta de Okabe e Ito, que también se distinguen con daltonismo. Lo que ya está en el diseño no cambia.
 */
import type { WorkplaneShape } from "@/types/layerling";

/** El azul de la lata y, después, los demás por orden. El rojo se queda para las marcas del centro de masas. */
export const PART_COLORS = ["#2f80d1", "#e69f00", "#009e73", "#cc79a7", "#e8d53a", "#7b5cc4", "#56b4e9", "#b5562a", "#7a8794", "#8bc34a"] as const;
/** Los colores con los que nacen las piezas propias antes de repartirlos. */
const STARTING = new Set(["#2f80d1", "#c98a2b", "#5b6470"]);

const same = (one: string | undefined, other: string) => one?.toLowerCase() === other;
const counts = (shape: WorkplaneShape) => !shape.hole && !shape.cansatGuide;

/** El primer color que no lleva ninguna pieza; con todos en uso, el menos repetido. */
export function nextPartColor(shapes: readonly WorkplaneShape[]): string {
  const used = PART_COLORS.map((color) => shapes.filter((shape) => counts(shape) && same(shape.color, color)).length);
  return PART_COLORS[used.indexOf(Math.min(...used))];
}

/** Las piezas nuevas, cada una de un color libre. Los huecos, las guías y lo que trae su propio color quedan igual. */
export function withPartColors(existing: readonly WorkplaneShape[], added: readonly WorkplaneShape[]): WorkplaneShape[] {
  const seen = [...existing];
  return added.map((shape) => {
    if (!counts(shape) || !STARTING.has(shape.color?.toLowerCase() ?? "")) return shape;
    const coloured = { ...shape, color: nextPartColor(seen) };
    seen.push(coloured);
    return coloured;
  });
}

/** Una tapa recién hecha lleva el color de su cuerpo: pasa a uno propio. Null si no hay nada que cambiar. */
export function lidColor(shapes: readonly WorkplaneShape[], lidId: string): string | null {
  const lid = shapes.find((shape) => shape.id === lidId);
  const body = lid && shapes.find((shape) => shape.id === lid.lidFor?.body);
  if (!lid || !body || lid.color?.toLowerCase() !== body.color?.toLowerCase()) return null;
  return nextPartColor(shapes);
}

/** Dónde dejar una tapa recién hecha para que no caiga encima de otra pieza suelta: al lado, hacia la derecha. */
export function clearSpot(shapes: readonly WorkplaneShape[], lidId: string, gapMm = 6): number | null {
  const lid = shapes.find((shape) => shape.id === lidId);
  if (!lid) return null;
  const others = shapes.filter((shape) => shape.id !== lidId && counts(shape) && !shape.hidden);
  const overlaps = (x: number) => others.filter((shape) =>
    Math.abs(shape.x - x) < (shape.width + lid.width) / 2 && Math.abs(shape.z - lid.z) < (shape.depth + lid.depth) / 2);
  let x = lid.x;
  for (let hit = overlaps(x); hit.length; hit = overlaps(x)) x = Math.max(...hit.map((shape) => shape.x + shape.width / 2)) + lid.width / 2 + gapMm;
  return x === lid.x ? null : x;
}
