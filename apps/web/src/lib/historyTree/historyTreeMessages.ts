/**
 * [mis-mejoras] Textos del panel de historial (línea de tiempo, versiones y ramas). Español e inglés; el resto de
 * idiomas usa el inglés. Van aparte de los mensajes de layerling, que exigen los 27 idiomas.
 */
import type { Language } from "@/lib/i18n";

const EN = {
  tool: "Version tree",
  toolHint: "Timeline, saved versions and branches of this design",
  title: "History",
  collapse: "Hide history",
  expand: "Show history",
  close: "Close",
  tabSteps: "Timeline",
  tabTree: "Versions & branches",
  stepNow: "now",
  stepHint: "Click to see the design as it was at this step. From there you can restore it or go on.",
  start: "Start",
  saveVersion: "Save version",
  versionName: "Version name",
  versionDefault: "Version {count}",
  versionSaved: "Version saved",
  branchName: "Branch from step {step}",
  branchHint: "Steps you undid and then left by doing something else. Nothing is lost: restore them here.",
  restore: "Restore",
  restoreHint: "Puts this version in the design as a new step (Undo takes it back).",
  restored: "Restored: {name}",
  rename: "Rename",
  remove: "Delete",
  removeConfirm: "Delete “{name}”? This cannot be undone.",
  noVersions: "No versions yet. Save one to mark a point you may want to come back to.",
  bodies: "{count} bodies",
  save: "Save",
  cancel: "Cancel",
  fileHint: "Named versions are kept inside the design: they go with its .lyl file.",
  fileFailed: "The versions do not fit in the design's file (2 MB). They stay in this browser: delete some to keep them in the design.",
  storageFull: "The browser has no room left for more versions: delete some.",
  mainLine: "Main line",
  steps: "{count} steps",
  atStep: "at step {step}",
} as const;

export type HistoryTreeKey = keyof typeof EN;

const ES: Record<HistoryTreeKey, string> = {
  tool: "Árbol de versiones",
  toolHint: "Línea de tiempo, versiones guardadas y ramas de este diseño",
  title: "Historial",
  collapse: "Ocultar historial",
  expand: "Mostrar historial",
  close: "Cerrar",
  tabSteps: "Línea de tiempo",
  tabTree: "Versiones y ramas",
  stepNow: "ahora",
  stepHint: "Pulsa para ver el diseño como estaba en este paso. Desde ahí puedes restaurarlo o seguir.",
  start: "Inicio",
  saveVersion: "Guardar versión",
  versionName: "Nombre de la versión",
  versionDefault: "Versión {count}",
  versionSaved: "Versión guardada",
  branchName: "Rama desde el paso {step}",
  branchHint: "Pasos que deshiciste y luego dejaste al hacer otra cosa. No se pierden: recupéralos aquí.",
  restore: "Restaurar",
  restoreHint: "Pone esta versión en el diseño como un paso nuevo (Deshacer la quita).",
  restored: "Restaurado: {name}",
  rename: "Renombrar",
  remove: "Borrar",
  removeConfirm: "¿Borrar «{name}»? No se puede deshacer.",
  noVersions: "Aún no hay versiones. Guarda una para marcar un punto al que quizá quieras volver.",
  bodies: "{count} cuerpos",
  save: "Guardar",
  cancel: "Cancelar",
  fileHint: "Las versiones con nombre van dentro del diseño: viajan con su archivo .lyl.",
  fileFailed: "Las versiones no caben en el archivo del diseño (2 MB). Siguen en este navegador: borra alguna para llevarlas en el diseño.",
  storageFull: "El navegador no tiene sitio para más versiones: borra alguna.",
  mainLine: "Línea principal",
  steps: "{count} pasos",
  atStep: "en el paso {step}",
};

export function historyTreeText(language: Language, key: HistoryTreeKey, values?: Record<string, string | number>) {
  const template: string = language === "es" ? ES[key] : EN[key];
  return values ? template.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match)) : template;
}
