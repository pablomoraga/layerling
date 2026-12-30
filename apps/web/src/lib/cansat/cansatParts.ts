/**
 * [mis-mejoras] Piezas del CanSat, hechas con las formas normales de layerling
 * (cilindro, tubo, caja, toroide), así que se editan como cualquier otra.
 * Medidas en mm; `elevation` es la cara de abajo de la pieza.
 */
import { HOOKS } from "@/lib/cansat/hookLid";
import type { WorkplaneShape } from "@/types/layerling";
import { forEachFramingWorldPoint } from "@/lib/editorMeshCore";
import { makeShapeFromAsset, toolbarShapeAssets } from "@/lib/shapeCatalog";
import { CANSAT_BATTERIES, CANSAT_RULES, type CansatBatteryId } from "@/lib/cansat/cansatRules";
import { normalizeVaseSettings } from "@/lib/vaseSettings";
import type { LidOptions } from "@/lib/lidTool";

export type CansatAxis = { x: number; z: number; elevation: number };

const GUIDE_COLOR = "#3a8ee6";
const PART_COLOR = "#2f80d1";
const ROUND_SIDES = 96;

function asset(kind: "cylinder" | "tube" | "box" | "torus") {
  const found = toolbarShapeAssets.find((candidate) => candidate.kind === kind);
  if (!found) throw new Error(`No library shape of kind ${kind}`);
  return found;
}

function part(
  kind: "cylinder" | "tube" | "box" | "torus",
  at: CansatAxis,
  size: { width: number; depth: number; height: number; bevel?: number },
  extra: Partial<WorkplaneShape>,
): WorkplaneShape {
  const shape = makeShapeFromAsset(asset(kind), { x: at.x, z: at.z, elevation: at.elevation }, {
    width: size.width,
    depth: size.depth,
    height: size.height,
    ...(kind === "box" ? {} : { sides: ROUND_SIDES }),
    ...(size.bevel !== undefined ? { bevel: size.bevel } : {}),
  });
  return {
    ...shape,
    width: size.width,
    depth: size.depth,
    height: size.height,
    ...(size.bevel !== undefined ? { bevel: size.bevel } : {}),
    x: at.x,
    z: at.z,
    elevation: at.elevation,
    color: PART_COLOR,
    ...extra,
  };
}

const ROUND_KINDS = new Set(["cylinder", "tube", "torus", "ring", "sphere", "halfSphere", "cone", "paraboloid"]);

/**
 * Distance from the can axis to the farthest point of the shape, in mm. Exact for upright round
 * shapes (centre distance + radius); for anything else its farthest corner (a can with a thread is a mesh, not a tube).
 */
export function radialExtent(shape: WorkplaneShape, box: { minX: number; maxX: number; minZ: number; maxZ: number }, axisX: number, axisZ: number) {
  const upright = Math.abs(shape.rotationX ?? 0) < 1e-6 && Math.abs(shape.rotationZ ?? 0) < 1e-6;
  if (ROUND_KINDS.has(shape.kind) && upright && Math.abs(shape.width - shape.depth) < 1e-6) {
    const cx = (box.minX + box.maxX) / 2;
    const cz = (box.minZ + box.maxZ) / 2;
    return Math.hypot(cx - axisX, cz - axisZ) + shape.width / 2;
  }
  let farthest = 0;
  forEachFramingWorldPoint(shape, (x, _y, z) => { farthest = Math.max(farthest, Math.hypot(x - axisX, z - axisZ)); });
  return farthest;
}

/** Is this shape one of the CanSat guides (can volume or top zone)? */
export function isCansatGuide(shape: Pick<WorkplaneShape, "cansatGuide">) {
  return Boolean(shape.cansatGuide);
}

export function findCansatAxis(shapes: readonly WorkplaneShape[]): CansatAxis | null {
  const guide = shapes.find((shape) => shape.cansatGuide && Math.abs(shape.height - CANSAT_RULES.heightMm) < 0.01);
  return guide ? { x: guide.x, z: guide.z, elevation: guide.elevation ?? 0 } : null;
}

/** The can volume and the +45 mm zone above it, both see-through guides. */
export function cansatGuides(at: CansatAxis, names: { can: string; zone: string }): WorkplaneShape[] {
  const d = CANSAT_RULES.diameterMm;
  return [
    part("cylinder", at, { width: d, depth: d, height: CANSAT_RULES.heightMm }, {
      name: names.can, color: GUIDE_COLOR, transparent: true, cansatGuide: true, locked: true,
    }),
    part("cylinder", { ...at, elevation: at.elevation + CANSAT_RULES.heightMm }, { width: d, depth: d, height: CANSAT_RULES.maxProtrusionMm }, {
      name: names.zone, color: "#9cc7f2", transparent: true, cansatGuide: true, locked: true,
    }),
  ];
}

/** A bought part with its own mass (a battery, a radio): a cylinder or a block. */
export const ownPart = (o: { name: string; width: number; depth: number; height: number; massG: number }, round: boolean) =>
  part(round ? "cylinder" : "box", { x: 0, z: 0, elevation: 0 }, o, { name: o.name, massG: o.massG, color: round ? "#c98a2b" : "#5b6470" });

/** A thin red rod that marks a place: a guide, so it is never printed or counted. */
export const cansatMark = (at: CansatAxis, size: { width: number; depth: number; height: number }, name: string) =>
  part("box", at, size, { name, color: "#d6342c", cansatGuide: true, cansatRole: "cog", locked: true });

export type HousingOptions = { outerMm: number; wallMm: number; heightMm: number };

/** Tube body with a base disc and the lid on top, assembled as it flies. */
export function cansatHousing(at: CansatAxis, o: HousingOptions, names: { body: string; base: string; lid: string }): WorkplaneShape[] {
  const outer = Math.min(o.outerMm, CANSAT_RULES.diameterMm);
  const wall = Math.max(0.8, Math.min(o.wallMm, outer / 4));
  const height = Math.max(wall * 2, Math.min(o.heightMm, CANSAT_RULES.heightMm));
  return [
    part("tube", at, { width: outer, depth: outer, height, bevel: wall }, { name: names.body }),
    part("cylinder", at, { width: outer, depth: outer, height: wall }, { name: names.base }),
    part("cylinder", { ...at, elevation: at.elevation + height }, { width: outer, depth: outer, height: wall }, { name: names.lid }),
  ];
}

export function housingInnerDiameter(o: HousingOptions, clearanceMm = 0.6) {
  return Math.max(0, Math.min(o.outerMm, CANSAT_RULES.diameterMm) - 2 * o.wallMm - clearanceMm);
}

/** A disc that sits inside the housing, with a hole for the wires. */
export function cansatTray(at: CansatAxis, housing: HousingOptions, atHeightMm: number, names: { tray: string; hole: string }): WorkplaneShape[] {
  const diameter = housingInnerDiameter(housing);
  const thickness = 2;
  const elevation = at.elevation + Math.max(housing.wallMm, atHeightMm);
  const holeD = Math.min(10, diameter / 3);
  return [
    part("cylinder", { ...at, elevation }, { width: diameter, depth: diameter, height: thickness }, { name: names.tray }),
    part("cylinder", { x: at.x + diameter / 4, z: at.z, elevation: elevation - 0.5 }, { width: holeD, depth: holeD, height: thickness + 1 }, { name: names.hole, hole: true }),
  ];
}

/** Holder for cells standing upright: a block with one hole per cell. */
export function cansatBatteryHolder(
  at: CansatAxis,
  battery: CansatBatteryId,
  count: number,
  names: { holder: string; hole: string },
): { shapes: WorkplaneShape[]; widthMm: number } {
  const cell = CANSAT_BATTERIES.find((candidate) => candidate.id === battery) ?? CANSAT_BATTERIES[0];
  const n = Math.max(1, Math.min(4, Math.round(count)));
  const wall = 1.6;
  const floor = 2;
  // A 9 V block is a box, not a cylinder.
  const isBlock = cell.diameterMm === 0;
  const cellW = isBlock ? 26.5 : cell.diameterMm + 0.6;
  const cellD = isBlock ? 17.5 : cell.diameterMm + 0.6;
  const width = n * cellW + (n + 1) * wall;
  const depth = cellD + 2 * wall;
  const height = Math.min(cell.lengthMm * 0.6, 35) + floor;
  const elevation = at.elevation + 2;
  const shapes: WorkplaneShape[] = [
    part("box", { ...at, elevation }, { width, depth, height }, { name: names.holder }),
  ];
  for (let i = 0; i < n; i += 1) {
    const cx = at.x - width / 2 + wall + cellW / 2 + i * (cellW + wall);
    shapes.push(part(isBlock ? "box" : "cylinder", { x: cx, z: at.z, elevation: elevation + floor }, { width: cellW, depth: cellD, height: height }, {
      name: `${names.hole} ${i + 1}`, hole: true,
    }));
  }
  return { shapes, widthMm: width };
}

/**
 * Four holes through a lid for the parachute's cords, 20 mm from its middle on a 64 mm lid. Knotted inside over a
 * washer, they pull on the whole plate, and the lid still prints flat (a ring on top would not).
 */
export function cansatCordHoles(lid: Pick<WorkplaneShape, "x" | "z" | "elevation" | "width" | "height">, name: string): WorkplaneShape[] {
  const radius = lid.width * 0.3125;
  return [0, 1, 2, 3].map((index) => {
    const angle = (index * Math.PI) / 2;
    const at = { x: lid.x + radius * Math.cos(angle), z: lid.z + radius * Math.sin(angle), elevation: (lid.elevation ?? 0) - 1 };
    return part("cylinder", at, { width: 4, depth: 4, height: lid.height + 2 }, { name: `${name} ${index + 1}`, hole: true, cansatRole: "cord" });
  });
}

/** A lid laid beside its can, also once it was drilled (a group then); a lid grouped with the can is part of the can. */
export function isLooseLid(shape: WorkplaneShape): boolean {
  const holds = (test: (entry: WorkplaneShape) => boolean) => (entry: WorkplaneShape): boolean => test(entry) || Boolean(entry.groupedShapes?.some(holds(test)));
  return holds((entry) => Boolean(entry.lidFor) || entry.cansatRole === "cord")(shape) && !holds((entry) => entry.cansatRole === "can")(shape);
}

/** The can's top lid (its last one: the bottom lid is made first), as long as it has no cord holes yet. */
export function findCansatLid(shapes: readonly WorkplaneShape[]) {
  const holdsCan = (shape: WorkplaneShape): boolean => shape.cansatRole === "can" || Boolean(shape.groupedShapes?.some(holdsCan));
  const can = shapes.find(holdsCan);
  return can ? shapes.filter((shape) => shape.lidFor?.body === can.id).at(-1) ?? null : null;
}

/* ------------------------------------------------------------------ can models (vase) */


export const CAN_MODELS = ["plain", "soda", "perforated", "cage"] as const;
export type CanModel = (typeof CAN_MODELS)[number];

export const PERFORATIONS = ["kreise", "waben", "voronoi", "rauten"] as const;
export type Perforation = (typeof PERFORATIONS)[number];

export type CanOptions = {
  model: CanModel;
  outerMm: number;
  heightMm: number;
  wallMm: number;
  bottomMm: number;
  perforation: Perforation;
  holeMm: number;
  webMm: number;
  /** Open at the bottom too, for a bottom lid: then the can is a plain tube. */
  openBottom?: boolean;
  /** Perforated band, % of the height. */
  fromPct: number;
  toPct: number;
};

export const CAN_DEFAULTS: CanOptions = {
  model: "plain", outerMm: 64, heightMm: 100, wallMm: 2, bottomMm: 2,
  perforation: "kreise", holeMm: 8, webMm: 3, fromPct: 15, toPct: 85,
};

/** A soda can's side: straight, a short chamfer at the bottom and the narrowed neck at the top. */
const SODA_PROFILE: [number, number][] = [[0, 0.9], [0.04, 1], [0.86, 1], [0.95, 0.86], [1, 0.84]];

/**
 * The can's body as a hollow vase (layerling's own "vase" shape), open at the top: its settings stay editable in the
 * vase panel, and the lid tool can close it.
 */
export function cansatCanBody(at: CansatAxis, o: CanOptions, name: string): WorkplaneShape {
  if (o.openBottom) {
    // A vase always has a floor; a tube is open at both ends, so the lid tool can close each of them.
    const height = Math.max(20, Math.min(o.heightMm, CANSAT_RULES.heightMm));
    const outer = Math.min(o.outerMm, CANSAT_RULES.diameterMm);
    return part("tube", at, { width: outer, depth: outer, height, bevel: Math.max(0.8, o.wallMm) }, { name, cansatRole: "can" });
  }
  const vaseAsset = toolbarShapeAssets.find((candidate) => candidate.kind === "vase");
  if (!vaseAsset) throw new Error("No vase shape in the library");
  const outer = Math.min(o.outerMm, CANSAT_RULES.diameterMm);
  const height = Math.max(20, Math.min(o.heightMm, CANSAT_RULES.heightMm));
  const perforated = o.model === "perforated" || o.model === "cage";
  const vase = normalizeVaseSettings({
    purpose: "vase",
    profile: o.model === "soda" ? "gezeichnet" : "zylinder",
    profilePoints: o.model === "soda" ? SODA_PROFILE : null,
    body: "hohl",
    innerShape: "folgt",
    wall: o.wallMm,
    bottom: o.bottomMm,
    diameter: outer,
    height,
    effect: "keine",
    lidMode: "keiner",
    printView: "nein",
    rimEdge: "gerade",
    baseEdge: o.model === "soda" ? "rund" : "gerade",
    baseEdgeSize: o.model === "soda" ? 3 : 1,
    floorSlope: o.model === "soda" ? 2 : 0,
    cutout: perforated ? (o.model === "cage" ? "rauten" : o.perforation) : "keine",
    cutoutSize: o.model === "cage" ? Math.max(o.holeMm, 24) : o.holeMm,
    cutoutWeb: o.model === "cage" ? Math.max(o.webMm, 4) : o.webMm,
    cutoutFrom: o.fromPct,
    cutoutTo: o.toPct,
  });
  const shape = makeShapeFromAsset(vaseAsset, { x: at.x, z: at.z, elevation: at.elevation }, { width: outer, depth: outer, height });
  return {
    ...shape,
    width: outer,
    depth: outer,
    height,
    x: at.x,
    z: at.z,
    elevation: at.elevation,
    name,
    color: PART_COLOR,
    vase,
    cansatRole: "can",
  };
}

export function findCansatCan(shapes: readonly WorkplaneShape[]) {
  return shapes.find((shape) => shape.cansatRole === "can") ?? null;
}

/* ------------------------------------------------------------------ lids (layerling's lid tool) */

export const CLOSURES = ["press", "thread", "bayonet", "click", "hooks", "screws"] as const;
export type Closure = (typeof CLOSURES)[number];

export type ClosureOptions = {
  closure: Closure;
  threadPitch: number;
  threadTurns: number;
  screwSize: "M2" | "M2.5" | "M3";
  screwFastener: "insert" | "selfTapping";
};

export const CLOSURE_DEFAULTS: ClosureOptions = { closure: "thread", threadPitch: 3, threadTurns: 2, screwSize: "M3", screwFastener: "insert" };

/**
 * The bayonet is the one closure that goes over the outside of the can: its cap is the can's diameter plus two lugs
 * (a fortieth of the diameter each, 1.2 mm at least), the gap (0.2 mm per side) and its wall (1.6 mm).
 * Measured: 70.8 mm on a 64 mm can, 62.4 mm on a 56 mm one.
 */
export function bayonetCapDiameter(canOuterMm: number, gapMm = 0.2) {
  return canOuterMm + 2 * (Math.min(2.5, Math.max(1.2, canOuterMm / 40)) + gapMm + 1.6);
}

/** The widest can (to 0.5 mm) whose bayonet cap still fits in the 66 mm of the rules. */
export const BAYONET_MAX_CAN_MM = 59;

/**
 * The lid tool's options for a CanSat closure; whatever is not said comes from the tool's own defaults. Every closure
 * but the bayonet goes inside the can's mouth (a plug, a thread screwed in): a cap over the rim makes the CanSat wider,
 * so the panel warns about a bayonet on a can over BAYONET_MAX_CAN_MM.
 */
/** Lo que pide el panel: las opciones de la herramienta Tapa y si después lleva ganchos (hookLid.ts). */
export type CansatLidOptions = Partial<LidOptions> & { hooks?: boolean };

export function lidOptionsFor(o: ClosureOptions): CansatLidOptions {
  const base: CansatLidOptions = { centreOnPlate: false };
  switch (o.closure) {
    case "press":
      return { ...base, type: "plug" };
    case "thread":
      return { ...base, type: "screwIn", threadPitch: o.threadPitch, threadTurns: o.threadTurns, threadStandard: "own" };
    case "bayonet":
      return { ...base, type: "bayonet" };
    case "click":
      return { ...base, type: "plug", clickBumps: true };
    case "hooks":
      // Una tapa por dentro honda, que hookLid.ts convierte en patas con diente.
      return { ...base, type: "plug", depth: HOOKS.arm, hooks: true };
    case "screws":
      return { ...base, type: "plug", cornerScrews: true, cornerScrewSize: o.screwSize, cornerScrewFastener: o.screwFastener };
  }
}

/** A short piece of the can to print first with its lid, to feel the closure before printing the whole can. */
export function closureTestTube(at: CansatAxis, can: Pick<CanOptions, "outerMm" | "wallMm">, closure: ClosureOptions, name: string): WorkplaneShape {
  const outer = Math.min(can.outerMm, CANSAT_RULES.diameterMm);
  const thread = closure.closure === "thread" ? closure.threadPitch * closure.threadTurns + 4 : 0;
  return part("tube", at, { width: outer, depth: outer, height: Math.max(12, thread, closure.closure === "hooks" ? HOOKS.arm + 8 : 0), bevel: Math.max(0.8, can.wallMm) }, { name });
}
