/** [mis-mejoras] La entrada de la aplicación: textos y el panel con el que se abre un diseño nuevo. */
import type { Language } from "@/lib/i18n";

export const START_PANELS = ["cansat", "electronics", "templates", "academy"] as const;
export type StartPanel = (typeof START_PANELS)[number];
const KEY = "layerling.startPanel";

export function askStartPanel(panel: StartPanel) {
  try {
    window.sessionStorage.setItem(KEY, panel);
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

const ES = {
  hello: "¿Qué quieres diseñar hoy?", nav: "Empezar con", data: "Copias y archivos",
  cansat: "CanSat", cansatHint: "Lata, tapas y paracaídas", electronics: "Electrónica", electronicsHint: "Placas y sensores Keyestudio",
  templates: "Plantillas", templatesHint: "Cajas y soportes a medida", academy: "Aprender", academyHint: "Tutoriales paso a paso",
};
const EN: typeof ES = {
  hello: "What do you want to design today?", nav: "Start with", data: "Backups and files",
  cansat: "CanSat", cansatHint: "Can, lids and parachute", electronics: "Electronics", electronicsHint: "Keyestudio boards and sensors",
  templates: "Templates", templatesHint: "Boxes and brackets to size", academy: "Learn", academyHint: "Step-by-step tutorials",
};
export const homeText = (language: Language) => (language === "es" ? ES : EN);
