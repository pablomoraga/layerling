/** [mis-mejoras] La medida clave de un paso del historial, para los que layerling cuenta sin ella. */
import { compareVersions } from "@/lib/historyTree/compareVersions";
import type { WorkplaneShape } from "@/types/layerling";

const known = new WeakMap<readonly WorkplaneShape[], WeakMap<readonly WorkplaneShape[], Map<string, string>>>();

export function stepMeasure(before: readonly WorkplaneShape[], after: readonly WorkplaneShape[], language: string, locale: string): string {
  let byAfter = known.get(before);
  if (!byAfter) known.set(before, (byAfter = new WeakMap()));
  let texts = byAfter.get(after);
  if (!texts) byAfter.set(after, (texts = new Map()));
  const key = `${language} ${locale}`;
  let text = texts.get(key);
  if (text === undefined) texts.set(key, (text = read(before, after, language, locale)));
  return text;
}

function read(before: readonly WorkplaneShape[], after: readonly WorkplaneShape[], language: string, locale: string): string {
  const was = new Map(before.map((shape) => [shape.id, shape]));
  const added = after.filter((shape) => !was.has(shape.id));
  const stay = new Set(after.map((shape) => shape.id));
  const removed = before.filter((shape) => !stay.has(shape.id));
  if (added.length === 1 && !removed.length) {
    const { width, depth, height } = added[0]!;
    return `${[width, depth, height].map((value) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)).join(" × ")} mm`;
  }
  if (added.length || removed.length) return "";
  const changed = after.filter((shape) => was.get(shape.id) !== shape);
  if (changed.length !== 1) return "";
  const [change] = compareVersions([was.get(changed[0]!.id)!], changed, language, locale);
  return change?.lines.filter((line) => line.includes("→") && /\d/.test(line)).slice(0, 2).join(" · ") ?? "";
}
