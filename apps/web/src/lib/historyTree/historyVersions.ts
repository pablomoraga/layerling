/**
 * [mis-mejoras] Versiones con nombre y ramas de un diseño, guardadas en el navegador por proyecto (las versiones,
 * también dentro del diseño: versionsFile.ts).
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
  /** Also kept inside the design's file (see versionsFile.ts). */
  filed?: boolean;
};

/** Where they were kept before: small (5 MB for the whole program), so a single CanSat with a thread filled it. */
const OLD_KEY = "layerling.versions.";
const DATABASE = "layerling-mis-mejoras";
const STORE = "versions";
const MAX_BRANCHES = 12;

function inStore<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = window.indexedDB.open(DATABASE, 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const database = opening.result;
      const transaction = database.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => { database.close(); resolve(request.result); };
      transaction.onerror = transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  });
}

function sound(value: unknown): DesignVersion[] {
  return Array.isArray(value) ? (value as DesignVersion[]).filter((entry) => entry && Array.isArray(entry.shapes)) : [];
}

export async function loadVersions(projectId: string | null | undefined): Promise<DesignVersion[]> {
  if (!projectId || typeof window === "undefined") return [];
  let old: DesignVersion[] = [];
  try {
    old = sound(JSON.parse(window.localStorage.getItem(OLD_KEY + projectId) ?? "[]"));
  } catch {
    // Unreadable: there is nothing to carry over.
  }
  try {
    const stored = sound(await inStore("readonly", (store) => store.get(projectId)));
    if (!old.length) return stored;
    const ids = new Set(stored.map((entry) => entry.id));
    const all = [...old.filter((entry) => !ids.has(entry.id)), ...stored];
    // Taken out of the old place only once they are safe in the new one.
    if (await saveVersions(projectId, all)) window.localStorage.removeItem(OLD_KEY + projectId);
    return all;
  } catch {
    return old;
  }
}

/** Saves the list; false when the browser has no room left for it. */
export async function saveVersions(projectId: string | null | undefined, versions: DesignVersion[]): Promise<boolean> {
  if (!projectId || typeof window === "undefined") return false;
  try {
    await inStore("readwrite", (store) => store.put(versions, projectId));
    return true;
  } catch {
    return false;
  }
}

/** Old branches go first when there are too many: they were kept for you, not asked for. */
export function withoutOldBranches(versions: DesignVersion[]): DesignVersion[] {
  const spare = versions.filter((entry) => entry.kind === "branch").slice(0, -MAX_BRANCHES);
  return spare.length ? versions.filter((entry) => !spare.includes(entry)) : versions;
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
