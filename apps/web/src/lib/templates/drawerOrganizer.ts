/** [mis-mejoras] Organizador de cajón: cajas sueltas que llenan un cajón a partir de su ancho, fondo y alto por dentro. Medidas en mm. */
import { solid } from "@/lib/templates/solids";
import type { WorkplaneShape } from "@/types/layerling";

export type DrawerOptions = { widthMm: number; depthMm: number; heightMm: number; across: number; deep: number; wallMm: number };
export const DRAWER_DEFAULTS: DrawerOptions = { widthMm: 300, depthMm: 200, heightMm: 60, across: 3, deep: 2, wallMm: 1.6 };
export const DRAWER_LIMITS = { side: [40, 1000], height: [15, 300], boxes: 6 } as const;

/** Holgura con el cajón a cada lado, separación entre cajas y aire por arriba para que el cajón cierre. */
const SIDE = 1, BETWEEN = 0.5, ABOVE = 2, FLOOR = 1.6, SMALLEST = 15;
/** Lo que cabe en la mayoría de impresoras domésticas. */
export const COMMON_BED = 220;

export function drawerBox(o: DrawerOptions) {
  const share = (inside: number, count: number) => (inside - 2 * SIDE - (count - 1) * BETWEEN) / count;
  const width = share(o.widthMm, o.across), depth = share(o.depthMm, o.deep), height = o.heightMm - ABOVE;
  return { width, depth, height, tooSmall: Math.min(width, depth) < SMALLEST, tooLarge: Math.max(width, depth, height) > COMMON_BED };
}

/** Cada caja con su hueco, colocadas como irán en el cajón, con el centro en `at`. */
export function drawerBoxes(o: DrawerOptions, at: { x: number; z: number }, name: string): { body: WorkplaneShape; cavity: WorkplaneShape }[] {
  const { width, depth, height } = drawerBox(o);
  const place = (index: number, count: number, size: number) => (index - (count - 1) / 2) * (size + BETWEEN);
  return Array.from({ length: o.across * o.deep }, (_, index) => {
    const x = at.x + place(index % o.across, o.across, width), z = at.z + place(Math.floor(index / o.across), o.deep, depth);
    return {
      body: solid("box", { x, z, elevation: 0 }, { width, depth, height }, { name: `${name} ${index + 1}` }),
      cavity: solid("box", { x, z, elevation: FLOOR }, { width: width - 2 * o.wallMm, depth: depth - 2 * o.wallMm, height }, { hole: true }),
    };
  });
}
