/**
 * [mis-mejoras] Reglas y cálculos del desafío CanSat (ESERO España / ESA).
 *
 * Fuente: Bases del Desafío CanSat 2026/2027, apartado 4 «Requisitos técnicos».
 * Todo en milímetros, gramos, segundos y newtons. Sin dependencias del editor,
 * para poder probarlo por separado.
 */

export const CANSAT_RULES = {
  /** R1: volumen de una lata de refresco. */
  diameterMm: 66,
  heightMm: 115,
  /** R1: antenas, paracaídas plegado, etc. pueden sobresalir arriba o abajo, nunca por los lados. */
  maxProtrusionMm: 45,
  /** R2: masa total, sistema de recuperación incluido. */
  minMassG: 300,
  maxMassG: 350,
  /** R4: autonomía mínima encendido. */
  minBatteryHours: 4,
  /** R7: la unión con el sistema de recuperación debe aguantar al menos esta fuerza. */
  recoveryAttachmentN: 50,
  /** R8: velocidad de descenso recomendada. */
  minDescentMs: 8,
  maxDescentMs: 12,
  /** R8: tiempo máximo de vuelo recomendado (170 s con aterrizaje controlado). */
  maxFlightS: 120,
  maxFlightControlledS: 170,
  /** R9: aceleración que debe soportar en el lanzamiento. */
  launchAccelerationG: 20,
  /** Altura aproximada de liberación según ESERO/ESA. */
  releaseAltitudeM: 1000,
} as const;

export const GRAVITY = 9.81;
export const SEA_LEVEL_AIR_DENSITY = 1.225;

/** Densidades típicas de filamento en g/cm³. */
export const CANSAT_MATERIALS = [
  { id: "pla", label: "PLA", density: 1.24 },
  { id: "petg", label: "PETG", density: 1.27 },
  { id: "abs", label: "ABS", density: 1.04 },
  { id: "asa", label: "ASA", density: 1.07 },
  { id: "tpu", label: "TPU", density: 1.21 },
  { id: "nylon", label: "Nylon (PA)", density: 1.14 },
] as const;

export type CansatMaterialId = (typeof CANSAT_MATERIALS)[number]["id"];

/** Coeficientes de arrastre orientativos para paracaídas. */
export const PARACHUTE_SHAPES = [
  { id: "flat", cd: 0.8 },
  { id: "hemispherical", cd: 1.5 },
  { id: "cruciform", cd: 0.8 },
  { id: "parasheet", cd: 0.75 },
] as const;

export type ParachuteShapeId = (typeof PARACHUTE_SHAPES)[number]["id"];

/* ---------------------------------------------------------------- masa */

/**
 * Masa de piezas impresas. El relleno no es macizo: paredes y capas superiores
 * cuentan enteras y el interior solo en la proporción de relleno. `shellShare`
 * es la parte del volumen que son paredes (0,35 es razonable en piezas pequeñas
 * de pared fina como las de un CanSat).
 */
export function printedMassG(volumeMm3: number, density: number, infill = 0.2, shellShare = 0.35): number {
  if (!(volumeMm3 > 0) || !(density > 0)) return 0;
  const fill = Math.min(1, Math.max(0, infill));
  const shell = Math.min(1, Math.max(0, shellShare));
  const effective = shell + (1 - shell) * fill;
  return (volumeMm3 / 1000) * density * effective;
}

export type CansatMassBreakdown = {
  printedG: number;
  electronicsG: number;
  parachuteG: number;
  totalG: number;
  /** Lastre que falta para llegar a 300 g (0 si ya llega). */
  ballastNeededG: number;
  /** Gramos que sobran por encima de 350 g (0 si no se pasa). */
  overG: number;
  status: "ok" | "light" | "heavy";
};

export function cansatMass(printedG: number, electronicsG: number, parachuteG: number): CansatMassBreakdown {
  const clean = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);
  const p = clean(printedG);
  const e = clean(electronicsG);
  const c = clean(parachuteG);
  const totalG = p + e + c;
  const ballastNeededG = Math.max(0, CANSAT_RULES.minMassG - totalG);
  const overG = Math.max(0, totalG - CANSAT_RULES.maxMassG);
  return {
    printedG: p,
    electronicsG: e,
    parachuteG: c,
    totalG,
    ballastNeededG,
    overG,
    status: overG > 0 ? "heavy" : ballastNeededG > 0 ? "light" : "ok",
  };
}

/* ---------------------------------------------------------- paracaídas */

export type ParachuteResult = {
  /** Superficie de referencia en m². */
  areaM2: number;
  /** Diámetro nominal en mm. */
  diameterMm: number;
  /** Tiempo de vuelo desde la altura dada, a velocidad constante, en s. */
  flightTimeS: number;
  /** Velocidad mínima para no pasar del tiempo máximo de vuelo, en m/s. */
  minSpeedForFlightTimeMs: number;
  descentInRange: boolean;
  flightTimeOk: boolean;
};

/**
 * Tamaño del paracaídas para bajar a `descentMs` en régimen estable:
 * m·g = ½·ρ·v²·Cd·A  →  A = 2·m·g / (ρ·v²·Cd).
 */
export function parachuteSize(
  massG: number,
  descentMs: number,
  cd: number,
  altitudeM: number = CANSAT_RULES.releaseAltitudeM,
  maxFlightS: number = CANSAT_RULES.maxFlightS,
  airDensity: number = SEA_LEVEL_AIR_DENSITY,
): ParachuteResult {
  const m = Math.max(0, massG) / 1000;
  const v = Math.max(0.1, descentMs);
  const c = Math.max(0.05, cd);
  const areaM2 = (2 * m * GRAVITY) / (airDensity * v * v * c);
  const diameterMm = Math.sqrt((4 * areaM2) / Math.PI) * 1000;
  const flightTimeS = Math.max(0, altitudeM) / v;
  return {
    areaM2,
    diameterMm,
    flightTimeS,
    minSpeedForFlightTimeMs: maxFlightS > 0 ? Math.max(0, altitudeM) / maxFlightS : 0,
    descentInRange: v >= CANSAT_RULES.minDescentMs && v <= CANSAT_RULES.maxDescentMs,
    flightTimeOk: flightTimeS <= maxFlightS,
  };
}

/** Velocidad de descenso que da un paracaídas ya hecho, de `diameterMm`. */
export function descentSpeedFor(massG: number, diameterMm: number, cd: number, airDensity = SEA_LEVEL_AIR_DENSITY): number {
  const m = Math.max(0, massG) / 1000;
  const r = Math.max(0, diameterMm) / 2000;
  const area = Math.PI * r * r;
  if (!(area > 0) || !(cd > 0)) return Infinity;
  return Math.sqrt((2 * m * GRAVITY) / (airDensity * cd * area));
}

/** Fuerza en el anclaje al abrirse el paracaídas, con un factor de choque orientativo. */
export function openingShockN(massG: number, shockFactor = 10): number {
  return (Math.max(0, massG) / 1000) * GRAVITY * Math.max(1, shockFactor);
}

/* ---------------------------------------------------------- dimensiones */

export type Box3 = { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };

export type EnvelopeCheck = {
  /** Distancia máxima desde el eje de la lata, en mm (se compara con el radio). */
  radialMm: number;
  /** Altura total ocupada, en mm. */
  heightMm: number;
  /** Lo que sobresale por los lados (debe ser 0). */
  sideOverflowMm: number;
  /** Lo que sobresale por arriba y por abajo de los 115 mm. */
  topOverflowMm: number;
  bottomOverflowMm: number;
  fitsBody: boolean;
  /** Cabe contando los 45 mm permitidos arriba y abajo para antenas, etc. */
  fitsWithProtrusions: boolean;
};

/**
 * Compara una caja (en mm, Y hacia arriba) con la lata, que tiene su base en
 * `baseY` y el eje vertical en (axisX, axisZ). Con una caja la comprobación
 * radial usa sus esquinas: es conservadora en piezas redondas giradas 45°.
 * `radialMm` puede venir ya calculado con precisión desde los vértices.
 */
export function checkEnvelope(
  box: Box3,
  axisX = 0,
  axisZ = 0,
  baseY = 0,
  radialMm?: number,
): EnvelopeCheck {
  const radius = CANSAT_RULES.diameterMm / 2;
  const dx = Math.max(Math.abs(box.minX - axisX), Math.abs(box.maxX - axisX));
  const dz = Math.max(Math.abs(box.minZ - axisZ), Math.abs(box.maxZ - axisZ));
  const radial = radialMm ?? Math.hypot(dx, dz);
  const top = baseY + CANSAT_RULES.heightMm;
  const topOverflowMm = Math.max(0, box.maxY - top);
  const bottomOverflowMm = Math.max(0, baseY - box.minY);
  const sideOverflowMm = Math.max(0, radial - radius);
  const tolerance = 0.01;
  return {
    radialMm: radial,
    heightMm: Math.max(0, box.maxY - box.minY),
    sideOverflowMm,
    topOverflowMm,
    bottomOverflowMm,
    fitsBody: sideOverflowMm <= tolerance && topOverflowMm <= tolerance && bottomOverflowMm <= tolerance,
    fitsWithProtrusions:
      sideOverflowMm <= tolerance
      && topOverflowMm <= CANSAT_RULES.maxProtrusionMm + tolerance
      && bottomOverflowMm <= CANSAT_RULES.maxProtrusionMm + tolerance,
  };
}

/* ---------------------------------------------------------------- pilas */

/** Pilas permitidas (R3 prohíbe LiPo). Medidas en mm, masa en g, capacidad típica en mAh. */
export const CANSAT_BATTERIES = [
  { id: "aa", label: "AA", diameterMm: 14.5, lengthMm: 50.5, massG: 23, mAh: 2000, volts: 1.5 },
  { id: "aaa", label: "AAA", diameterMm: 10.5, lengthMm: 44.5, massG: 11.5, mAh: 1000, volts: 1.5 },
  { id: "18650", label: "18650 Li-ion", diameterMm: 18.6, lengthMm: 65.2, massG: 46, mAh: 2600, volts: 3.7 },
  { id: "9v", label: "9 V", diameterMm: 0, lengthMm: 48.5, massG: 45, mAh: 500, volts: 9 },
] as const;

export type CansatBatteryId = (typeof CANSAT_BATTERIES)[number]["id"];

/** Horas de autonomía con un consumo medio en mA (pilas en serie: misma capacidad). */
export function batteryHours(mAh: number, averageCurrentMa: number, usable = 0.8): number {
  if (!(averageCurrentMa > 0)) return Infinity;
  return (Math.max(0, mAh) * usable) / averageCurrentMa;
}
