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

/** Las pruebas de layerling comparan con sus textos: tests/vitest.config.ts lo apaga y misMejoras.test.ts prueba lo nuestro. */
const SHOWN = process.env.NEXT_PUBLIC_OWN_BRAND !== "off";

export function ownBrandText(language: Language, key: string, text: string, shown = SHOWN): string {
  if (!shown) return text;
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
