/** [mis-mejoras] La entrada de la aplicación: textos y el panel con el que se abre un diseño nuevo. */
import type { Language } from "@/lib/i18n";

export const START_PANELS = ["cansat", "electronics", "templates", "academy", "bricks"] as const;
export type StartPanel = (typeof START_PANELS)[number];
const KEY = "layerling.startPanel";
const PROJECT_KEY = "layerling.startProject";
/** A guided project to begin, or (`again` false) to go on with. */
export type StartProject = { project: string; again: boolean };

export function askStartPanel(panel: StartPanel, course?: StartProject) {
  try {
    window.sessionStorage.setItem(KEY, panel);
    if (course) window.sessionStorage.setItem(PROJECT_KEY, JSON.stringify(course));
    else window.sessionStorage.removeItem(PROJECT_KEY);
  } catch {
    // Sin almacenamiento, el diseño se abre igual, sin el panel.
  }
}

/** The panel asked for on the start page, once: opening a design later starts without it. */
export function takeStartPanel(): StartPanel | null {
  try {
    const panel = window.sessionStorage.getItem(KEY);
    window.sessionStorage.removeItem(KEY);
    return START_PANELS.find((id) => id === panel) ?? null;
  } catch {
    return null;
  }
}

export function takeStartProject(): StartProject | null {
  try {
    const raw = window.sessionStorage.getItem(PROJECT_KEY);
    window.sessionStorage.removeItem(PROJECT_KEY);
    const value = raw ? (JSON.parse(raw) as Partial<StartProject> | null) : null;
    return value && typeof value.project === "string" ? { project: value.project, again: value.again === true } : null;
  } catch {
    return null;
  }
}

/** How far each guided project is (kept by AcademyPanel). */
export function readCourseProgress(): Record<string, { step: number; finished: boolean } | undefined> {
  try {
    const parsed = JSON.parse(window.localStorage.getItem("layerling.academy") ?? "null") as { projects?: Record<string, { step: number; finished: boolean }> } | null;
    return parsed?.projects ?? {};
  } catch {
    return {};
  }
}

const ES = {
  hello: "¿Qué quieres diseñar hoy?", nav: "Empezar con", data: "Copias y archivos",
  cansat: "CanSat", cansatHint: "Lata, tapas y paracaídas", electronics: "Electrónica", electronicsHint: "Placas y sensores Keyestudio",
  templates: "Plantillas", templatesHint: "Cajón, cajas, dron y coche", academy: "Aprender", academyHint: "Proyectos y guías",
  bricks: "Bricks", bricksHint: "Piezas de construcción",
  learnTitle: "¿Qué quieres aprender?", learnIntro: "Elige un proyecto y el programa te guía paso a paso mientras lo haces.", close: "Cerrar",
  projects: "Proyectos guiados", guides: "Guías", finished: "Terminado",
  quick: "Guía rápida", quickHint: "Lo más usado y sus atajos", full: "Guía completa", fullHint: "Todo el programa, por temas",
  teacher: "Espacio del profesor", teacherHint: "Infografías y clases preparadas",
};
const EN: typeof ES = {
  hello: "What do you want to design today?", nav: "Start with", data: "Backups and files",
  cansat: "CanSat", cansatHint: "Can, lids and parachute", electronics: "Electronics", electronicsHint: "Keyestudio boards and sensors",
  templates: "Templates", templatesHint: "Drawer, boxes, drone and car", academy: "Learn", academyHint: "Projects and guides",
  bricks: "Bricks", bricksHint: "Construction parts",
  learnTitle: "What do you want to learn?", learnIntro: "Pick a project and the program guides you step by step as you make it.", close: "Close",
  projects: "Guided projects", guides: "Guides", finished: "Finished",
  quick: "Quick guide", quickHint: "What you use most, and its shortcuts", full: "Full guide", fullHint: "The whole program, by topic",
  teacher: "Teacher's space", teacherHint: "Infographics and ready lessons (in Spanish)",
};
export const homeText = (language: Language) => (language === "es" ? ES : EN);
