/**
 * [mis-mejoras] Plantillas: diseños que se crean con unas pocas medidas, hechos con formas normales de layerling.
 * Medidas en mm.
 */
import { makeShapeFromAsset, toolbarShapeAssets } from "@/lib/shapeCatalog";
import { SBC_BOARDS, sbcBoardExtent, type SbcBoard, type SbcBoardType } from "@/lib/sbcBoards";
import type { WorkplaneShape } from "@/types/layerling";

type At = { x: number; z: number; elevation: number };
const COLOR = "#2f80d1";

function solid(kind: "box" | "cylinder" | "wedge", at: At, size: { width: number; depth: number; height: number }, extra: Partial<WorkplaneShape> = {}): WorkplaneShape {
  const asset = toolbarShapeAssets.find((entry) => entry.kind === kind && entry.id === kind);
  if (!asset) throw new Error(`No library shape of kind ${kind}`);
  return { ...makeShapeFromAsset(asset, at, { ...size, ...(kind === "cylinder" ? { sides: 48 } : {}) }), ...size, ...at, color: COLOR, ...extra };
}

export type BoardBoxOptions = { board: SbcBoardType; wallMm: number; gapMm: number; headroomMm: number };
export const BOARD_BOX_DEFAULTS: BoardBoxOptions = { board: "arduinoNano", wallMm: 2, gapMm: 1, headroomMm: 18 };
/** Room under the board for its solder joints. */
export const BOARD_BOX_POST_MM = 5;

/** What hangs under the board (pins, a card slot): 0 or less. */
const under = (board: SbcBoard) => Math.min(0, ...board.parts.map((part) => (part.underside ? -part.height : 0)));

/** The box, what empties it, and what then goes into it: posts under the board and their screw holes. */
export function boardBox(o: BoardBoxOptions, at: { x: number; z: number }, name: string) {
  const board = SBC_BOARDS[o.board];
  const inner = { width: board.width + 2 * o.gapMm, depth: board.depth + 2 * o.gapMm };
  const floor = Math.max(1.6, o.wallMm);
  const post = Math.max(BOARD_BOX_POST_MM, 1 - under(board));
  const boardAt = floor + post;
  const height = boardAt + board.thickness + o.headroomMm;
  const body = solid("box", { ...at, elevation: 0 }, { width: inner.width + 2 * o.wallMm, depth: inner.depth + 2 * o.wallMm, height }, { name });
  const cavity = solid("box", { ...at, elevation: floor }, { ...inner, height: height - floor + 1 }, { hole: true });
  const place = (x: number, y: number) => ({ x: at.x + x - board.width / 2, z: at.z + board.depth / 2 - y });
  const inside: WorkplaneShape[] = [];
  if (board.holes.length) {
    for (const [x, y, own] of board.holes) {
      const hole = own ?? board.holeDiameter;
      inside.push(
        solid("cylinder", { ...place(x, y), elevation: floor - 0.2 }, { width: hole + 3, depth: hole + 3, height: post + 0.2 }),
        // A self-tapping screw cuts its own thread in a hole a little smaller than the board's.
        solid("cylinder", { ...place(x, y), elevation: floor }, { width: Math.max(1.4, hole - 0.7), depth: Math.max(1.4, hole - 0.7), height: post + 1 }, { hole: true }),
      );
    }
  } else {
    // No mounting holes: a rest under the middle of each short end.
    for (const x of [1.5, board.width - 1.5]) {
      inside.push(solid("box", { ...place(x, board.depth / 2), elevation: floor - 0.2 }, { width: 3, depth: Math.min(8, board.depth / 2), height: post + 0.2 }));
    }
  }
  return { body, cavity, inside, boardAt };
}

/** How far the sockets reach out so that they cut through the wall. */
export const boardBoxReach = (o: BoardBoxOptions) => Math.min(10, o.wallMm + o.gapMm + 1);

/** Moves a board made at the plate's middle so that its plate (not the whole of its sockets) is centred at `at`. */
export function placeBoard(shape: WorkplaneShape, o: Pick<BoardBoxOptions, "board">, clearance: number, reach: number, at: At): WorkplaneShape {
  const board = SBC_BOARDS[o.board];
  const extent = sbcBoardExtent(board, clearance, reach);
  return {
    ...shape,
    x: shape.x + at.x + (extent.minX + extent.maxX) / 2 - board.width / 2,
    z: shape.z + at.z + board.depth / 2 - (extent.minY + extent.maxY) / 2,
    // The shape stands on its lowest part, which may hang under the board.
    elevation: (shape.elevation ?? 0) + at.elevation + extent.bottom,
  };
}

export type BracketOptions = { widthMm: number; depthMm: number; heightMm: number; thicknessMm: number; screwMm: number };
export const BRACKET_DEFAULTS: BracketOptions = { widthMm: 40, depthMm: 40, heightMm: 40, thicknessMm: 4, screwMm: 4 };

/** An angle bracket with a rib in the middle and two screw holes in each plate, beside the rib. */
export function bracket(o: BracketOptions, at: { x: number; z: number }, name: string) {
  const t = o.thicknessMm;
  const hole = o.screwMm + 0.4;
  const base = solid("box", { ...at, elevation: 0 }, { width: o.widthMm, depth: o.depthMm, height: t }, { name });
  const backZ = at.z - o.depthMm / 2;
  const rise = o.heightMm - t;
  const run = o.depthMm - t;
  const rest: WorkplaneShape[] = [
    solid("box", { x: at.x, z: backZ + t / 2, elevation: 0 }, { width: o.widthMm, depth: t, height: o.heightMm }),
    // The wedge's right angle is at +x: turned a quarter, it goes into the corner between the two plates.
    solid("wedge", { x: at.x, z: backZ + t + run * 0.35 - 0.1, elevation: t - 0.1 }, { width: run * 0.7, depth: t, height: rise * 0.7 }, { rotation: 90 }),
  ];
  const side = o.widthMm / 4 + t / 4;
  for (const x of [at.x - side, at.x + side]) {
    rest.push(solid("cylinder", { x, z: at.z + t / 2, elevation: -1 }, { width: hole, depth: hole, height: t + 2 }, { hole: true }));
    const height = t + 2;
    rest.push(solid("cylinder", { x, z: backZ + t / 2, elevation: (o.heightMm + t) / 2 - height / 2 }, { width: hole, depth: hole, height }, { hole: true, rotationX: 90 }));
  }
  return { base, rest };
}

/** The free place for the board nearest to `at`, within a plate of 200 mm; `at` itself when there is none. */
export function freeSpot(board: { width: number; depth: number }, shapes: readonly WorkplaneShape[], at: { x: number; z: number }) {
  const taken = shapes.map((shape) => {
    // A turned shape is taken as its largest circle.
    const turned = (shape.rotation ?? 0) % 180 !== 0 || shape.rotationX || shape.rotationZ;
    const reach = Math.hypot(shape.width, shape.depth, shape.height) / 2;
    return { x: shape.x, z: shape.z, w: turned ? reach : shape.width / 2, d: turned ? reach : shape.depth / 2 };
  });
  const steps = Array.from({ length: 41 }, (_, i) => (i - 20) * 5);
  const spots = steps.flatMap((x) => steps.map((z) => ({ x, z })))
    .filter(({ x, z }) => Math.abs(x) + board.width / 2 <= 100 && Math.abs(z) + board.depth / 2 <= 100)
    .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  const spot = spots.find(({ x, z }) => taken.every((other) =>
    Math.abs(at.x + x - other.x) >= other.w + board.width / 2 + 4 || Math.abs(at.z + z - other.z) >= other.d + board.depth / 2 + 4));
  return { x: at.x + (spot?.x ?? 0), z: at.z + (spot?.z ?? 0) };
}
