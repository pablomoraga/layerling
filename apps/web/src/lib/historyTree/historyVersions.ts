/**
 * [mis-mejoras] Versiones con nombre y ramas de un diseño, guardadas en el navegador por proyecto.
 * Una versión es una copia de los cuerpos en un momento; una rama es lo que quedaba por rehacer cuando se hizo
 * otra cosa después de deshacer (layerling lo tiraría).
 */
import type { WorkplaneShape } from "@/types/layerling";

export type DesignVersion = {
  id: string;
  name: string;
  kind: "version" | "branch";
  /** When it was saved, ms since 1970. */
  at: number;
  /** The step of the main line it hangs from (its index in the history then). */
  step: number;
  /** For a branch: how many steps it had. */
  steps?: number;
  shapes: WorkplaneShape[];
};

const KEY = "layerling.versions.";
const MAX_BRANCHES = 12;

export function loadVersions(projectId: string | null | undefined): DesignVersion[] {
  if (!projectId || typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY + projectId);
    const parsed = raw ? (JSON.parse(raw) as DesignVersion[]) : [];
    return Array.isArray(parsed) ? parsed.filter((entry) => entry && Array.isArray(entry.shapes)) : [];
  } catch {
    return [];
  }
}

/** Saves the list; false when the browser has no room left for it. */
export function saveVersions(projectId: string | null | undefined, versions: DesignVersion[]): boolean {
  if (!projectId || typeof window === "undefined") return false;
  // Old branches go first when there are too many: they were kept for you, not asked for.
  const branches = versions.filter((entry) => entry.kind === "branch");
  const kept = branches.length > MAX_BRANCHES
    ? versions.filter((entry) => entry.kind !== "branch" || branches.indexOf(entry) >= branches.length - MAX_BRANCHES)
    : versions;
  try {
    window.localStorage.setItem(KEY + projectId, JSON.stringify(kept));
    return true;
  } catch {
    return false;
  }
}

export function newVersionId() {
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

type Entry = { fingerprint: string; shapes: WorkplaneShape[] };

/**
 * The redo steps a new step threw away: when the history before had states after its index and the new one
 * went another way from that index. Null when nothing was thrown away.
 */
export function droppedBranch(before: readonly Entry[], beforeIndex: number, after: readonly Entry[]): { step: number; steps: number; shapes: WorkplaneShape[] } | null {
  if (beforeIndex < 0 || beforeIndex >= before.length - 1) return null;
  const shared = before[beforeIndex];
  // The history may have dropped its oldest states meanwhile: find the shared state by its fingerprint.
  const at = after.findIndex((entry) => entry.fingerprint === shared.fingerprint);
  if (at < 0 || at + 1 >= after.length) return null;
  if (after[at + 1].fingerprint === before[beforeIndex + 1].fingerprint) return null;
  const last = before[before.length - 1];
  return { step: at, steps: before.length - 1 - beforeIndex, shapes: last.shapes };
}
