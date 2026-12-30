/** [mis-mejoras] Qué cambió entre dos momentos de un diseño, pieza a pieza y con sus medidas. No toca el diseño. */
import type { WorkplaneShape } from "@/types/layerling";

export type PieceChange = { kind: "added" | "removed" | "changed"; name: string; lines: string[] };

const ES = {
  length: "Longitud", width: "Anchura", diameter: "Diámetro", height: "Altura", wall: "Pared", floor: "Fondo", corner: "Radio de esquina",
  thickness: "Grosor de la tapa", gap: "Holgura de la tapa", depth: "Encaje de la tapa", sides: "Lados", text: "Texto", name: "Nombre", colour: "Color", colourLine: "Color cambiado",
  moved: "Movida {mm} mm", turned: "Girada", toHole: "Ahora es un orificio", toSolid: "Ahora es sólida", hidden: "Oculta", shown: "Visible",
  fillet: "Redondeo", chamfer: "Chaflán", chamfillet: "Chaflán redondeado", shell: "Pared", texture: "Textura", off: "quitado", on: "nuevo, {value}",
  partAdded: "Añadido dentro: {name}", partRemoved: "Quitado de dentro: {name}", grouped: "Agrupada con otras piezas", other: "Otros ajustes",
};
const EN: typeof ES = {
  length: "Length", width: "Width", diameter: "Diameter", height: "Height", wall: "Wall", floor: "Floor", corner: "Corner radius",
  thickness: "Lid thickness", gap: "Lid gap", depth: "Lid depth", sides: "Sides", text: "Text", name: "Name", colour: "Colour", colourLine: "Colour changed",
  moved: "Moved {mm} mm", turned: "Turned", toHole: "Now a hole", toSolid: "Now solid", hidden: "Hidden", shown: "Shown",
  fillet: "Fillet", chamfer: "Chamfer", chamfillet: "Rounded chamfer", shell: "Wall", texture: "Texture", off: "removed", on: "new, {value}",
  partAdded: "Added inside: {name}", partRemoved: "Removed from inside: {name}", grouped: "Grouped with other parts", other: "Other settings",
};
type Text = typeof ES;

const parts = (shape: WorkplaneShape): WorkplaneShape[] => (shape.groupedShapes ?? []).flatMap((part) => (part.groupedShapes?.length ? [part, ...parts(part)] : [part]));
const ROUND = new Set(["cylinder", "tube", "sphere", "vase", "cone", "halfSphere", "torus", "ring"]);

function pieceLines(a: WorkplaneShape, b: WorkplaneShape, x: Text, write: (value: number) => string, inside = false): string[] {
  const lines: string[] = [];
  const said = (label: string, from: string, to: string) => lines.push(`${label}: ${from} → ${to}`);
  const measure = (label: string, from: unknown, to: unknown, unit = " mm") => {
    if (typeof from !== "number" || typeof to !== "number" || Math.abs(from - to) < 0.05) return;
    said(label, write(from) + unit, write(to) + unit);
  };
  if (a.name !== b.name && !inside) said(x.name, a.name, b.name);
  if (a.text !== b.text && (a.text || b.text)) said(x.text, `«${a.text ?? ""}»`, `«${b.text ?? ""}»`);
  const round = ROUND.has(a.kind) && ROUND.has(b.kind) && Math.abs(a.width - a.depth) < 0.05 && Math.abs(b.width - b.depth) < 0.05;
  if (round) measure(x.diameter, a.width, b.width);
  else {
    // Como en el panel de propiedades: la longitud va hacia el fondo y la anchura a lo ancho.
    measure(x.length, a.depth, b.depth);
    measure(x.width, a.width, b.width);
  }
  measure(x.height, a.height, b.height);
  if (a.kind === "tube" && b.kind === "tube") measure(x.wall, a.bevel, b.bevel);
  measure(x.corner, a.cornerFillet ?? 0, b.cornerFillet ?? 0);
  measure(x.sides, a.sides, b.sides, "");
  if (a.vase && b.vase) {
    measure(x.wall, a.vase.wall, b.vase.wall);
    measure(x.floor, a.vase.bottom, b.vase.bottom);
  }
  const lidA = a.lidFor?.options, lidB = b.lidFor?.options;
  if (lidA && lidB) {
    measure(x.thickness, lidA.thickness, lidB.thickness);
    measure(x.gap, lidA.gap, lidB.gap);
    measure(x.depth, lidA.depth, lidB.depth);
  }
  for (const kind of ["shell", "fillet", "chamfer", "chamfillet", "surfaceTexture"] as const) {
    const amounts = (shape: WorkplaneShape) => (shape.edgeTreatments ?? []).filter((entry) => entry.kind === kind).map((entry) => `${write(entry.amount)} mm`).join(" + ");
    const [from, to] = [amounts(a), amounts(b)];
    const label = kind === "surfaceTexture" ? x.texture : x[kind];
    if (from === to) continue;
    if (!from) lines.push(`${label}: ${x.on.replace("{value}", () => to)}`);
    else if (!to) lines.push(`${label}: ${x.off}`);
    else said(label, from, to);
  }
  if (Boolean(a.hole) !== Boolean(b.hole)) lines.push(b.hole ? x.toHole : x.toSolid);
  if (!a.hole && !b.hole && a.color?.toLowerCase() !== b.color?.toLowerCase()) lines.push(x.colourLine);
  if (!inside) {
    if (Boolean(a.hidden) !== Boolean(b.hidden)) lines.push(b.hidden ? x.hidden : x.shown);
    const far = Math.hypot(a.x - b.x, a.z - b.z, (a.elevation ?? 0) - (b.elevation ?? 0));
    if (far >= 0.05) lines.push(x.moved.replace("{mm}", () => write(far)));
    const turn = (shape: WorkplaneShape) => [shape.rotation ?? 0, shape.rotationX ?? 0, shape.rotationZ ?? 0];
    if (turn(a).some((angle, axis) => Math.abs(((angle - turn(b)[axis]!) % 360 + 540) % 360 - 180) > 0.05 && Math.abs(angle - turn(b)[axis]!) % 360 > 0.05)) lines.push(x.turned);
  }
  return lines;
}

/** Empareja cada pieza de antes con la de ahora: por su identidad, por lo que lleva dentro o, si se rehízo, por su nombre. */
function pairs(before: readonly WorkplaneShape[], after: readonly WorkplaneShape[]) {
  const left = new Set(after);
  const found = new Map<WorkplaneShape, WorkplaneShape>();
  const inside = new Map(after.map((shape) => [shape, new Set([shape.id, ...parts(shape).map((part) => part.id)])]));
  const pass = (fits: (a: WorkplaneShape, b: WorkplaneShape) => boolean) => {
    for (const a of before) {
      if (found.has(a)) continue;
      const b = [...left].find((shape) => fits(a, shape));
      if (b) {
        found.set(a, b);
        left.delete(b);
      }
    }
  };
  pass((a, b) => a.id === b.id);
  pass((a, b) => [a.id, ...parts(a).map((part) => part.id)].some((id) => inside.get(b)!.has(id)));
  pass((a, b) => a.name === b.name && Boolean(a.lidFor) === Boolean(b.lidFor));
  return { found, added: [...left] };
}

export function compareVersions(before: readonly WorkplaneShape[], after: readonly WorkplaneShape[], language: string, locale?: string): PieceChange[] {
  const x = language === "es" ? ES : EN;
  const write = (value: number) => new Intl.NumberFormat(locale ?? language, { maximumFractionDigits: 2 }).format(value);
  const { found, added } = pairs(before, after);
  const changes: PieceChange[] = [];
  for (const a of before) {
    const b = found.get(a);
    if (!b) {
      changes.push({ kind: "removed", name: a.name, lines: [] });
      continue;
    }
    const lines: string[] = [];
    // Una pieza suelta que ahora está en un grupo se compara consigo misma, no con el grupo.
    const own = !a.groupedShapes?.length && b.id !== a.id ? parts(b).find((part) => part.id === a.id) : undefined;
    if (own) lines.push(...pieceLines(a, own, x, write, true), x.grouped);
    else lines.push(...pieceLines(a, b, x, write));
    const old = new Map(parts(a).map((part) => [part.id, part]));
    if (old.size) {
      const now = parts(b);
      for (const part of now) {
        const was = old.get(part.id);
        if (!was) lines.push(x.partAdded.replace("{name}", () => part.name));
        else lines.push(...pieceLines(was, part, x, write, true).map((line) => `${part.name} · ${line}`));
        old.delete(part.id);
      }
      for (const part of old.values()) lines.push(x.partRemoved.replace("{name}", () => part.name));
    }
    if (lines.length) changes.push({ kind: "changed", name: b.name, lines: [...new Set(lines)] });
  }
  for (const shape of added) changes.push({ kind: "added", name: shape.name, lines: [] });
  return changes;
}
