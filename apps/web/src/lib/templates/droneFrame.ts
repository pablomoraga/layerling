/**
 * [mis-mejoras] Bastidor de minidrón para una placa ESP32 y cuatro motores de escobillas sin núcleo, con una batería 1S.
 * Diseño propio. La configuración (XIAO ESP32-S3, motores 720, hélices de 55 mm, 1S) es la de proyectos publicados que
 * vuelan: ResQmesh y LiteWing (CircuitDigest) y ESP-FLY (Seeed). El bastidor de ResQmesh pesa 7,4 g. Medidas en mm, pesos en g.
 */
import { solid, type At } from "@/lib/templates/solids";
import type { WorkplaneShape } from "@/types/layerling";

export const DRONE_MOTORS = {
  "615": { diameter: 6, prop: 30 }, "716": { diameter: 7, prop: 46 }, "720": { diameter: 7, prop: 55 }, "8520": { diameter: 8.5, prop: 65 },
} as const;
export type DroneMotor = keyof typeof DRONE_MOTORS;
export type DroneOptions = { motor: DroneMotor; propMm: number; boardWidthMm: number; boardDepthMm: number; fitMm: number; restG: number; thrustG: number };
export const DRONE_DEFAULTS: DroneOptions = { motor: "720", propMm: 55, boardWidthMm: 30, boardDepthMm: 30, fitMm: 0.1, restG: 32, thrustG: 25 };

const FLOOR = 1.6, ARM = { width: 5, height: 5 }, POD = { wall: 1.4, height: 10 }, RIM = { wall: 1.2, height: 3 }, PROP_GAP = 6;

/** Separación entre motores vecinos: las hélices no se tocan, ni barren la placa. */
export function droneSpan(o: DroneOptions) {
  const tray = Math.max(o.boardWidthMm, o.boardDepthMm) + 2 * RIM.wall;
  // Del centro de la hélice a la esquina de la bandeja, en diagonal, tiene que caber el radio de la hélice.
  const clear = Math.SQRT2 * (tray / 2) + o.propMm / 2 + 2;
  return Math.max(o.propMm + PROP_GAP, clear * Math.SQRT2);
}

export function droneFrame(o: DroneOptions, at: { x: number; z: number }, name: string) {
  const bore = DRONE_MOTORS[o.motor].diameter + o.fitMm;
  const pod = bore + 2 * POD.wall;
  const half = droneSpan(o) / 2;
  const tray = { width: o.boardWidthMm + 2 * RIM.wall, depth: o.boardDepthMm + 2 * RIM.wall };
  const on = (x: number, z: number, elevation: number): At => ({ x: at.x + x, z: at.z + z, elevation });
  const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
  const body = solid("box", on(0, 0, 0), { ...tray, height: FLOOR + RIM.height }, { name });
  const rest: WorkplaneShape[] = [
    solid("box", on(0, 0, FLOOR), { width: o.boardWidthMm, depth: o.boardDepthMm, height: RIM.height + 1 }, { hole: true }),
  ];
  // Los brazos van de la esquina de la bandeja al motor; el orificio de la bandeja no los toca.
  const inner = Math.min(tray.width, tray.depth) / 2 - RIM.wall;
  const start = Math.SQRT2 * inner, end = Math.SQRT2 * half - bore / 2 - 0.4;
  for (const [sx, sz] of corners) {
    const middle = (start + end) / 2 / Math.SQRT2;
    rest.push(
      solid("box", on(sx * middle, sz * middle, 0), { width: end - start, depth: ARM.width, height: ARM.height }, { rotation: sx * sz > 0 ? -45 : 45 }),
      solid("cylinder", on(sx * half, sz * half, 0), { width: pod, depth: pod, height: POD.height }),
    );
  }
  for (const [sx, sz] of corners) rest.push(solid("cylinder", on(sx * half, sz * half, -1), { width: bore, depth: bore, height: POD.height + 2 }, { hole: true }));
  // Dos ranuras para la cinta de la batería y el paso del USB por delante, que además marca el frente.
  for (const side of [-1, 1]) rest.push(solid("box", on(side * (o.boardWidthMm / 2 - 3), 0, -1), { width: 2.4, depth: Math.min(14, o.boardDepthMm - 8), height: FLOOR + 2 }, { hole: true }));
  rest.push(solid("box", on(0, tray.depth / 2, FLOOR), { width: 11, depth: 4 * RIM.wall, height: RIM.height + 1 }, { hole: true }));
  return { body, rest, span: 2 * half, pod, overall: 2 * half + o.propMm };
}

/** Peso del bastidor en PLA macizo (1,24 g/cm³), por arriba; con el resto, la relación entre empuje y peso. */
export function droneBudget(o: DroneOptions) {
  const bore = DRONE_MOTORS[o.motor].diameter + o.fitMm;
  const tray = { width: o.boardWidthMm + 2 * RIM.wall, depth: o.boardDepthMm + 2 * RIM.wall };
  const inner = Math.min(o.boardWidthMm, o.boardDepthMm) / 2;
  const arm = Math.max(0, droneSpan(o) / Math.SQRT2 - bore / 2 - Math.SQRT2 * inner);
  const mm3 = tray.width * tray.depth * FLOOR + (tray.width * tray.depth - o.boardWidthMm * o.boardDepthMm) * RIM.height
    + 4 * arm * ARM.width * ARM.height + 4 * (Math.PI / 4) * ((bore + 2 * POD.wall) ** 2 - bore ** 2) * POD.height;
  const frameG = (mm3 / 1000) * 1.24;
  const totalG = frameG + o.restG;
  const ratio = (4 * o.thrustG) / totalG;
  return { frameG, totalG, ratio, tone: ratio >= 2 ? "ok" as const : ratio >= 1.5 ? "warn" as const : "bad" as const };
}
