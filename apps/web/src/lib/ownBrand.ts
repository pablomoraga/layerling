/**
 * [mis-mejoras] El nombre de esta versión. layerling pide que las copias publicadas lleven nombre y logo propios, así
 * que los textos de la interfaz dicen TrazoCube. Se cambia al mostrarlos: los ficheros de textos siguen siendo los de
 * layerling y se actualizan sin conflictos. Los archivos .lyl y lo guardado en el navegador no cambian.
 */
import type { Language } from "@/lib/languages";

export const OWN_NAME = "TrazoCube";
export const OWN_AUTHOR = "pablomoraga";
export const ORIGINAL_URL = "https://github.com/henmedia/layerling";
export const OWN_SITE = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://trazocube.netlify.app";

/** Textos que hablan del proyecto original: donativos, su formato, sus versiones, sus vídeos y herramientas suyas. */
const ABOUT_THE_ORIGINAL = [
  "dashboard.sponsor", "dashboard.update", "supportNudge.", "support.", "welcome.videos", "welcome.switchImport", "import.fromTinkercad",
  "export.lyl.description", "guide.files.project", "workspace.mouseSchemeLayerling", "workspace.spaceMouse3dxConnected", "font.systemNeedsHttps",
];
/** Nombres técnicos que no son el del programa: la web original, sus órdenes y su acceso directo. */
const NAME = /(?<!Start |Export to |[\w./-])layerling(?![\w-]|\.(?:com|de)\b| server)/gi;

/** Textos propios: avisos de una línea, y otro nombre para la guía de layerling, que se llamaba igual que la de aquí. */
const OWN_TEXTS: Partial<Record<Language, Record<string, string>>> = {
  es: {
    "editor.guide": "Guía de herramientas", "guide.title": "Guía de herramientas", "dashboard.welcomeLink": "Bienvenida",
    "storageNotice.line": "Estos diseños solo están en este navegador. Con «{button}», arriba, los guardas en un archivo.",
    "storageNotice.changed": "Última copia: {when}. Diseños nuevos o cambiados desde entonces: {count}.",
    "storageNotice.chooseFolder": "Tus diseños solo están en este navegador. Elige una carpeta y se guardará una copia cada hora.",
    "storageNotice.overdue": "Sin copia desde hace {days} días. Guarda una en un archivo.",
    "storageNotice.urgentDays": "Sin copia desde hace {days} días. Guarda una ahora en un archivo.",
    "storageNotice.urgentNever": "Tus {count} diseños solo están en este navegador. Guarda una copia en un archivo.",
    "storageNotice.urgentNeverOne": "Tu diseño solo está en este navegador. Guarda una copia en un archivo.",
  },
  en: {
    "editor.guide": "Tool guide", "guide.title": "Tool guide", "dashboard.welcomeLink": "Welcome",
    "storageNotice.line": "These designs are only in this browser. “{button}” above saves them to a file.",
    "storageNotice.changed": "Last backup: {when}. New or changed designs since then: {count}.",
    "storageNotice.chooseFolder": "Your designs are only in this browser. Choose a folder to get a copy every hour.",
    "storageNotice.overdue": "No backup for {days} days. Save one to a file.",
    "storageNotice.urgentDays": "No backup for {days} days. Save one to a file now.",
    "storageNotice.urgentNever": "Your {count} designs are only in this browser. Save a copy to a file.",
    "storageNotice.urgentNeverOne": "Your design is only in this browser. Save a copy to a file.",
  },
};

/** Las pruebas de layerling comparan con sus textos: tests/vitest.config.ts lo apaga y misMejoras.test.ts prueba lo nuestro. */
const SHOWN = process.env.NEXT_PUBLIC_OWN_BRAND !== "off";

export function ownBrandText(language: Language, key: string, text: string, shown = SHOWN): string {
  if (!shown) return text;
  const own = OWN_TEXTS[language]?.[key];
  if (own) return own;
  if (key === "brand.tagline") return language === "es" ? "Para impresión 3D" : language === "en" ? "For 3D printing" : text;
  if (!/layerling/i.test(text) || ABOUT_THE_ORIGINAL.some((start) => key.startsWith(start))) return text;
  return text.replace(NAME, (word) => (word === "LAYERLING" ? OWN_NAME.toUpperCase() : OWN_NAME));
}

/** El texto tal como está en los ficheros de layerling, para reconocer una frase ya mostrada. */
export const originalBrandText = (text: string) => text.replaceAll(OWN_NAME, "layerling").replaceAll(OWN_NAME.toUpperCase(), "LAYERLING");

export const ownNotice = (language: Language) =>
  language === "es"
    ? { before: "Versión independiente basada en ", after: ". No es la oficial.", code: "Código" }
    : { before: "Independent version based on ", after: ". Not the official one.", code: "Source" };

/** Cómo se presenta el programa en los archivos 3MF. */
export const THREEMF_APPLICATION = SHOWN ? OWN_NAME : "layerling";
