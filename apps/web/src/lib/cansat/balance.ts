/** [mis-mejoras] Centro de gravedad del CanSat colgado de su tapa, con el paracaídas ya abierto (no cuenta). */
import type { Language } from "@/lib/i18n";

export type Point = [number, number, number];
type Mesh = { vertices: ReadonlyArray<readonly [number, number, number]>; faces: ReadonlyArray<readonly [number, number, number]> };

/** The middle of the volume a closed mesh holds; of its surface when the mesh does not hold `volumeMm3` (an open one). */
export function meshCentre({ vertices, faces }: Mesh, volumeMm3: number): Point {
  const origin = vertices[0] ?? [0, 0, 0];
  let volume = 0;
  let area = 0;
  const byVolume: Point = [0, 0, 0];
  const byArea: Point = [0, 0, 0];
  for (const [i, j, k] of faces) {
    const [a, b, c] = [vertices[i], vertices[j], vertices[k]].map((v) => (v ? [v[0] - origin[0], v[1] - origin[1], v[2] - origin[2]] : null));
    if (!a || !b || !c) continue;
    const cross = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]];
    const piece = (a[0] * cross[0] + a[1] * cross[1] + a[2] * cross[2]) / 6;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const face = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    volume += piece;
    area += face;
    for (const axis of [0, 1, 2]) {
      byVolume[axis] += (piece * (a[axis] + b[axis] + c[axis])) / 4;
      byArea[axis] += (face * (a[axis] + b[axis] + c[axis])) / 3;
    }
  }
  const closed = Math.abs(volume) > 1e-9 && Math.abs(Math.abs(volume) - volumeMm3) <= 0.02 * volumeMm3;
  const [sum, total] = closed ? [byVolume, volume] : [byArea, area || 1];
  return [0, 1, 2].map((axis) => origin[axis] + sum[axis] / total) as Point;
}

export type Load = { name?: string; grams: number; at: Point };
/** The can as it stands: its axis, the height of its floor and of its top. */
export type CanStand = { x: number; z: number; bottom: number; top: number; radius: number };
export type Balance = {
  massG: number;
  /** Above the can's floor. */
  heightMm: number;
  /** From the axis: to the right (x) and towards the front (z). */
  offX: number;
  offZ: number;
  offsetMm: number;
  /** How far it hangs from upright at most: from cords that meet right at the lid. Longer cords make it less. */
  tiltDeg: number;
  /** Loads that stand beside the can: not counted. */
  outside: number;
  hangs: "ok" | "tilts";
  low: boolean;
};
/** Beyond this it hangs visibly askew; a guide of ours, not a rule of the challenge. */
export const TILT_LIMIT_DEG = 5;
const OUTSIDE_ROOM_MM = 45;

export function balance(loads: readonly Load[], rest: { grams: number; heightMm: number }, can: CanStand): Balance | null {
  const inside = loads.filter(({ at }) => Math.hypot(at[0] - can.x, at[2] - can.z) <= can.radius + 3 && at[1] >= can.bottom - OUTSIDE_ROOM_MM && at[1] <= can.top + OUTSIDE_ROOM_MM);
  const all: Load[] = [...inside, { grams: Math.max(0, rest.grams), at: [can.x, can.bottom + rest.heightMm, can.z] }];
  const massG = all.reduce((sum, load) => sum + load.grams, 0);
  if (!(massG > 0) || !(can.top > can.bottom)) return null;
  const middle = (axis: 0 | 1 | 2) => all.reduce((sum, load) => sum + load.grams * load.at[axis], 0) / massG;
  const offX = middle(0) - can.x;
  const offZ = middle(2) - can.z;
  const heightMm = middle(1) - can.bottom;
  const offsetMm = Math.hypot(offX, offZ);
  const tiltDeg = (Math.atan2(offsetMm, Math.max(1, can.top - can.bottom - heightMm)) * 180) / Math.PI;
  return { massG, heightMm, offX, offZ, offsetMm, tiltDeg, outside: loads.length - inside.length, hangs: tiltDeg <= TILT_LIMIT_DEG ? "ok" : "tilts", low: heightMm <= 0.55 * (can.top - can.bottom) };
}

/** Where the ballast that is missing goes to bring the middle back over the axis; `enough` is false when it would not fit. */
export function ballastPlace(state: Balance, ballastG: number, can: CanStand) {
  if (!(ballastG > 0)) return null;
  const needed = (state.offsetMm * state.massG) / ballastG;
  const most = can.radius - 8;
  const radiusMm = Math.min(needed, most);
  const share = state.offsetMm > 0 ? radiusMm / state.offsetMm : 0;
  return { radiusMm, x: -state.offX * share, z: -state.offZ * share, enough: needed <= most };
}

const ES = {
  title: "Equilibrio",
  empty: "Crea la lata para calcular su centro de gravedad.",
  busy: "Midiendo las piezas…",
  failed: "No se han podido medir los cuerpos.",
  height: "Altura desde el fondo", offset: "Separación del eje", mass: "Masa contada, sin paracaídas",
  ok: "Colgará casi recto: {tilt}° de inclinación como máximo.",
  tilts: "Colgará torcido, hasta {tilt}°. Acerca las piezas pesadas al centro.",
  low: "El peso está en la mitad baja: así se balancea menos.",
  high: "El peso queda alto. Baja las pilas o el lastre.",
  ballast: "Coloca los {grams} g de lastre que faltan a {radius} mm del eje, en la marca verde, y quedará centrado.",
  ballastMiddle: "Coloca los {grams} g de lastre que faltan abajo y en el centro.",
  ballastPart: "Los {grams} g de lastre en la marca verde ayudan, pero no bastan: mueve también alguna pieza.",
  rest: "Hay {grams} g de electrónica sin dibujar. Se suponen en el eje, a esta altura:",
  restAt: "Altura",
  allDrawn: "Toda la electrónica está dibujada.",
  outside: "{count} piezas están fuera de la lata y no cuentan. Ponlas en su sitio.",
  outsideOne: "Una pieza está fuera de la lata y no cuenta. Ponla en su sitio.",
  front: "De frente", above: "Desde arriba",
  picture: "Lata de frente y desde arriba, con el centro de gravedad en rojo",
  mark: "Marcar en el diseño", update: "Actualizar la marca", unmark: "Quitar la marca",
  marked: "Centro de gravedad marcado", unmarked: "Marca del centro de gravedad quitada", markName: "Centro de gravedad (guía)",
  note: "Es una estimación: las tapas se cuentan ya puestas. Confírmalo colgando el CanSat de sus cuerdas.",
};
const EN: typeof ES = {
  title: "Balance",
  empty: "Create the can to work out its centre of gravity.",
  busy: "Measuring the parts…",
  failed: "The bodies could not be measured.",
  height: "Height above the floor", offset: "Distance from the axis", mass: "Mass counted, without the parachute",
  ok: "It will hang almost upright: {tilt}° off at most.",
  tilts: "It will hang askew, up to {tilt}°. Bring the heavy parts nearer the middle.",
  low: "The weight is in the lower half: it swings less that way.",
  high: "The weight sits high. Lower the batteries or the ballast.",
  ballast: "Put the {grams} g of ballast you need {radius} mm from the axis, at the green mark, and it will be centred.",
  ballastMiddle: "Put the {grams} g of ballast you need at the bottom, in the middle.",
  ballastPart: "The {grams} g of ballast at the green mark help but are not enough: move a part as well.",
  rest: "{grams} g of electronics are not drawn. They are taken to be on the axis, at this height:",
  restAt: "Height",
  allDrawn: "All the electronics are drawn.",
  outside: "{count} parts are outside the can and do not count. Put them in their place.",
  outsideOne: "One part is outside the can and does not count. Put it in its place.",
  front: "From the front", above: "From above",
  picture: "The can from the front and from above, with its centre of gravity in red",
  mark: "Mark it in the design", update: "Update the mark", unmark: "Remove the mark",
  marked: "Centre of gravity marked", unmarked: "Centre of gravity mark removed", markName: "Centre of gravity (guide)",
  note: "This is an estimate: lids are counted as closed. Confirm it by hanging the CanSat from its cords.",
};
export const balanceText = (language: Language) => (language === "es" ? ES : EN);
