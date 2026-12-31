/**
 * [mis-mejoras] Qué botón se ilumina en cada paso de los tutoriales. De cada lista se ilumina el primero que se ve: así,
 * con el menú cerrado señala el menú y, al abrirlo, la herramienta de dentro.
 */
import { t, type MessageKey } from "@/lib/i18n";

/** Una herramienta de la cinta: su texto y el grupo donde está, por si el grupo sale plegado. */
type Tool = { tool: MessageKey; group: string };
export type StepTarget = string | Tool;

const css = {
  search: '[data-tool-card="top-command-search"]',
  hole: ".shape-inspector .hole-choice",
  solid: ".shape-inspector .solid-choice",
  unfold: '[data-testid="inspector-unfold"]:not(.open)',
  inspector: ".shape-inspector:not(.minimized) .shape-inspector-header",
};
const shape = (...ids: string[]): StepTarget[] => [...ids.map((id) => `[data-tool-card="shape-${id}"]`), '.toolbar-section[data-group="shapes"] .shape-menu-trigger'];
const tool = (name: string, group: string): StepTarget[] => [{ tool: name as MessageKey, group }];
const sizes: StepTarget[] = [".dimension-label:not(:disabled)", css.unfold, css.inspector];
const colour: StepTarget[] = [css.solid, css.unfold];
const search: StepTarget[] = [css.search];
const drop = tool("editor.tool.dropToWorkplane", "arrange");
const group = tool("editor.tool.group", "combine");
const SKETCH_TAB = '[data-own-mode="sketch"]';
const historyOpen = '[data-testid="history-tree-cube-button"]';
const panel = (testId: string, tab: string): StepTarget[] => [`[data-testid="${testId}"]`, `[data-testid="${tab}"]`];

const TARGETS: Record<string, StepTarget[]> = {
  "keychain/box": shape("box"), "keychain/plate": sizes, "keychain/hole": [css.hole, css.unfold, ...shape("cylinder")], "keychain/text": shape("text"),
  "keychain/raise": drop, "keychain/colour": colour, "keychain/align": tool("editor.tool.align", "arrange"), "keychain/group": group,
  "keychain/export": tool("editor.export", "manage"),
  "jar/cyl": shape("cylinder"), "jar/shell": search, "jar/lid": search, "jar/edge": tool("editor.tool.fillet", "edgesWalls"), "jar/place": drop,
  "jar/version": ['[data-testid="history-save-version"]', historyOpen],
  "stand/sketch": [SKETCH_TAB],
  "stand/draw": ['[data-tool-card="sketch-finish"]:not(:disabled)', '[data-tool-card="sketch-line"]', '[data-tool-card="sketch-extrude"]', SKETCH_TAB],
  "stand/fillet": tool("editor.tool.fillet", "edgesWalls"), "stand/mirror": tool("editor.tool.mirror", "mirrorPattern"),
  "stand/workplane": ['[data-tool-card="view-workplane"]'], "stand/cable": [css.hole, css.unfold, ...group],
  "organizer/create": panel("template-create", "templates-tab"), "organizer/colour": colour, "organizer/hide": tool("editor.tool.hideSelected", "visibility"),
  "cansat/tab": ['[data-testid="cansat-tab"]'], "cansat/volume": panel("cansat-guides-add", "cansat-tab"), "cansat/can": panel("cansat-can-create", "cansat-tab"),
  "cansat/lid": panel("cansat-top-lid", "cansat-tab"), "cansat/ring": panel("cansat-cord-holes", "cansat-tab"),
  "cansat/history": ['[data-testid="history-timeline-open"]', ".history-timeline-steps", historyOpen],
  "wheel/disc": shape("cylinder"), "wheel/tread": search, "wheel/hole": [css.hole, css.unfold, ...shape("cylinder")],
  "wheel/ring": tool("editor.tool.array", "mirrorPattern"), "wheel/group": group,
  "caterpillar/bar": shape("box"), "caterpillar/round": [css.unfold, css.inspector], "caterpillar/flexi": search, "caterpillar/colours": [css.unfold, css.inspector], "caterpillar/print": search,
  "cookie/shape": shape("heart"), "cookie/copy": tool("editor.tool.duplicate", "clipboard"), "cookie/cutter": search, "cookie/mold": search,
  "hook/plate": shape("box"), "hook/ball": shape("sphere"), "hook/arm": tool("editor.tool.hull", "combine"), "hook/fuse": tool("editor.tool.blend", "combine"), "hook/mount": search,
  "vase/vase": search, "vase/band": search, "vase/split": search, "vase/exploded": search, "vase/flat": drop,
  "boardcase/board": ['[data-testid="electronics-panel"] [data-testid^="electronics-box-"]', '[data-testid="electronics-tab"]'],
  "boardcase/case": panel("template-create", "electronics-tab"),
  "boardcase/clearance": search, "boardcase/exploded": search, "boardcase/layers": search,
};

export const stepTargets = (project: string, step: string): readonly StepTarget[] => TARGETS[`${project}/${step}`] ?? [];

const seen = (element: Element | null | undefined): element is HTMLElement => {
  if (!(element instanceof HTMLElement)) return false;
  const box = element.getBoundingClientRect();
  if (box.width < 4 || box.height < 4) return false;
  const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  return Boolean(top && (element.contains(top) || top.contains(element)));
};

/** El botón que se ve ahora mismo para este paso, o null (tapado, en un menú cerrado o sin botón propio). */
export function findStepTarget(targets: readonly StepTarget[]): HTMLElement | null {
  for (const target of targets) {
    if (typeof target === "string") {
      const found = [...document.querySelectorAll(target)].find(seen);
      if (found) return found as HTMLElement;
      continue;
    }
    const section = document.querySelector(`.toolbar-section[data-group="${target.group}"]`);
    const label = t(target.tool);
    const button = [...(section?.querySelectorAll("button") ?? [])].find((entry) => entry.getAttribute("aria-label") === label);
    if (seen(button)) return button;
    const folded = section?.querySelector(".toolbar-collapse-trigger");
    if (seen(folded)) return folded;
  }
  return null;
}
