/** [mis-mejoras] Las formas normales de layerling con las que se hacen las plantillas. Medidas en mm. */
import { makeShapeFromAsset, toolbarShapeAssets } from "@/lib/shapeCatalog";
import type { WorkplaneShape } from "@/types/layerling";

export type At = { x: number; z: number; elevation: number };
export const TEMPLATE_COLOR = "#2f80d1";

export function solid(kind: "box" | "cylinder" | "wedge", at: At, size: { width: number; depth: number; height: number }, extra: Partial<WorkplaneShape> = {}): WorkplaneShape {
  const asset = toolbarShapeAssets.find((entry) => entry.kind === kind && entry.id === kind);
  if (!asset) throw new Error(`No library shape of kind ${kind}`);
  return { ...makeShapeFromAsset(asset, at, { ...size, ...(kind === "cylinder" ? { sides: 48 } : {}) }), ...size, ...at, color: TEMPLATE_COLOR, ...extra };
}
