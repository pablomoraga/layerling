/** [mis-mejoras] Un diseño «sin título» y vacío toma el nombre de lo primero que se crea con una plantilla. */
import { isUntitledName } from "@/lib/exportNames";
import type { WorkplaneShape } from "@/types/layerling";

/** El nombre nuevo, o null: nunca cambia uno que haya puesto la persona, ni el de un diseño que ya tiene piezas. */
export function autoDesignName(current: string, untitledPattern: string, shapes: readonly WorkplaneShape[], wanted: string): string | null {
  const name = wanted.trim();
  if (!name || !isUntitledName(current, untitledPattern)) return null;
  return shapes.some((shape) => !shape.cansatGuide) ? null : name;
}

/** 300 × 200, sin decimales que no hacen falta. */
export const sizesText = (...sizes: number[]) => sizes.map((size) => String(Math.round(size * 10) / 10)).join(" × ");
