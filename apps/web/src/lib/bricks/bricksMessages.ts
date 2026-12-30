/** [mis-mejoras] Textos del apartado Bricks, en español e inglés. */
import type { Language } from "@/lib/i18n";

const ES = {
  title: "Bricks", hint: "Piezas de construcción con tus medidas", close: "Cerrar Bricks",
  intro: "Elige un sistema, pon cuántas unidades mide y pulsa Crear. Después puedes cambiar la pieza como cualquier otra.",
  brick: "Bricks de tetones", brickHint: "Encajan con los ladrillos de juguete habituales.",
  su: "Barras de 12,5 mm", suHint: "Orificios de 7 mm. Compatible con STEMFIE.",
  inch: "Tiras de media pulgada", inchHint: "Orificios cada 12,7 mm para tornillo M4, como los juegos metálicos clásicos.",
  part: "Pieza", length: "Largo", width: "Ancho", height: "Alto en placas", play: "Ajuste", thickness: "Grosor", holes: "orificios", studs: "tetones", plates: "placas",
  kind: { block: "Ladrillo", plate: "Placa", tile: "Placa lisa", slope: "Rampa", round: "Redonda", pinHole: "Ladrillo con orificios", arch: "Arco", beam: "Viga con orificios" },
  perforated: { beam: "Barra", plate: "Placa", angle: "Ángulo" },
  playHint: "0 es la medida normal. Si aprieta, sube 0,05; si baila, baja. Imprime antes una pieza pequeña para probar.",
  create: "Crear pieza", working: "Creando…", done: "Pieza creada.", failed: "No se ha podido crear la pieza. Prueba con otras medidas.",
  legal: "Piezas compatibles, no oficiales. TrazoCube no tiene relación con LEGO, Meccano ni STEMFIE, que son marcas de sus dueños.",
};
const EN: typeof ES = {
  title: "Bricks", hint: "Construction parts in your sizes", close: "Close Bricks",
  intro: "Choose a system, set how many units long it is and press Create. You can change the part afterwards like any other.",
  brick: "Studded bricks", brickHint: "They fit the usual toy bricks.",
  su: "12.5 mm beams", suHint: "7 mm holes. STEMFIE-compatible.",
  inch: "Half-inch strips", inchHint: "Holes every 12.7 mm for M4 screws, like the classic metal sets.",
  part: "Part", length: "Length", width: "Width", height: "Height in plates", play: "Fit", thickness: "Thickness", holes: "holes", studs: "studs", plates: "plates",
  kind: { block: "Brick", plate: "Plate", tile: "Tile", slope: "Slope", round: "Round", pinHole: "Brick with holes", arch: "Arch", beam: "Beam with holes" },
  perforated: { beam: "Beam", plate: "Plate", angle: "Angle" },
  playHint: "0 is the normal size. Too tight: raise it by 0.05; too loose: lower it. Print a small part first to try.",
  create: "Create part", working: "Creating…", done: "Part created.", failed: "The part could not be made. Try other sizes.",
  legal: "Compatible, unofficial parts. TrazoCube is not related to LEGO, Meccano or STEMFIE, which are trademarks of their owners.",
};
export const bricksText = (language: Language) => (language === "es" ? ES : EN);
