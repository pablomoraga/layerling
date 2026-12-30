/** [mis-mejoras] Vista explosionada: cuánto se aparta cada pieza. Solo cuentas; no toca el diseño. */
export type ExplodeAxis = "x" | "y" | "z";
export type ExplodeBox = { min: [number, number, number]; max: [number, number, number] };

/** Abre la vista desde el menú de visibilidad o el buscador de comandos, sin pasar otra función por el editor. */
export const EXPLODED_VIEW_EVENT = "trazocube:exploded-view";
export const askExplodedView = () => window.dispatchEvent(new Event(EXPLODED_VIEW_EVENT));

const INDEX: Record<ExplodeAxis, number> = { x: 0, y: 1, z: 2 };
const TOUCH = 0.01;

/** El hueco entre piezas con el deslizador al máximo: en proporción al conjunto. */
export function explodeGap(boxes: readonly ExplodeBox[]): number {
  let size = 0;
  for (const axis of [0, 1, 2]) {
    size = Math.max(size, Math.max(...boxes.map((box) => box.max[axis]!)) - Math.min(...boxes.map((box) => box.min[axis]!)));
  }
  return Math.max(3, size * 0.18);
}

/**
 * Lo que avanza cada pieza por el eje (en coordenadas de la escena, `y` hacia arriba). Van en el orden en que están
 * montadas; cada una se aparta de las anteriores con las que coincide vista por ese eje. Así una placa sale entera de
 * su caja, la tapa queda encima, y cuatro tornillos iguales suben juntos.
 */
export function explodeOffsets(boxes: readonly ExplodeBox[], axis: ExplodeAxis, gap = boxes.length ? explodeGap(boxes) : 0): number[] {
  const along = INDEX[axis];
  const across = [0, 1, 2].filter((index) => index !== along);
  const middle = (box: ExplodeBox) => (box.min[along]! + box.max[along]!) / 2;
  const length = (box: ExplodeBox) => box.max[along]! - box.min[along]!;
  // Lo que está dentro de otra pieza sale después de ella: la placa deja la caja por la boca, no a través del fondo.
  const holders = boxes.map((box, index) => boxes.filter((other, place) => place !== index && length(other) > length(box)
    && [0, 1, 2].every((side) => box.min[side]! >= other.min[side]! - 1 && box.max[side]! <= other.max[side]! + 1)));
  const turn = boxes.map((box, index) => Math.max(middle(box), ...holders[index]!.map(middle)));
  // En el mismo sitio, primero la que envuelve a las demás.
  const order = boxes.map((_, index) => index).sort((a, b) => {
    return turn[a]! - turn[b]! || holders[a]!.length - holders[b]!.length || middle(boxes[a]!) - middle(boxes[b]!) || length(boxes[b]!) - length(boxes[a]!) || a - b;
  });
  const offsets = boxes.map(() => 0);
  order.forEach((index, place) => {
    const box = boxes[index]!;
    for (const earlier of order.slice(0, place)) {
      const other = boxes[earlier]!;
      const facing = across.every((side) => box.min[side]! < other.max[side]! - TOUCH && box.max[side]! > other.min[side]! + TOUCH);
      if (!facing) continue;
      offsets[index] = Math.max(offsets[index]!, offsets[earlier]! + other.max[along]! + gap - box.min[along]!);
    }
  });
  return offsets;
}

const ES = {
  title: "Vista explosionada", hint: "Separa las piezas para ver cómo va montado. Tu diseño no cambia.", amount: "Separación",
  direction: "Dirección", up: "Hacia arriba", side: "A la derecha", depth: "Hacia delante", image: "Guardar imagen", close: "Cerrar",
  few: "Hacen falta al menos dos piezas a la vista. Si están agrupadas en un solo cuerpo, desagrúpalas antes.",
  still: "En esta dirección no hay piezas montadas una sobre otra. Prueba otra dirección, o coloca las piezas en su sitio en el diseño.",
  holes: "Los orificios sueltos no se muestran: agrúpalos con su pieza para verlos.", turn: "Arrastra para girar, rueda para acercar",
  failed: "El navegador no ha podido abrir esta vista. Cierra otras pestañas con diseños 3D y vuelve a probar.", file: "vista-explosionada",
};
const EN: typeof ES = {
  title: "Exploded view", hint: "Moves the parts apart to show how they fit together. Your design does not change.", amount: "Distance",
  direction: "Direction", up: "Upwards", side: "To the right", depth: "Forwards", image: "Save picture", close: "Close",
  few: "This needs at least two visible parts. If they are grouped into one body, ungroup them first.",
  still: "No parts sit on one another in this direction. Try another direction, or put the parts in place in the design.",
  holes: "Loose holes are not shown: group them with their part to see them.", turn: "Drag to turn, scroll to zoom",
  failed: "The browser could not open this view. Close other tabs with 3D designs and try again.", file: "exploded-view",
};
export const explodedText = (language: string) => (language === "es" ? ES : EN);
