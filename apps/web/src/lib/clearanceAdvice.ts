/** [mis-mejoras] Aviso cuando la holgura es pequeña para el material con el que se imprime. Orientativo: no impide nada. */
import { useSyncExternalStore } from "react";
import { usePrinterPlay } from "@/lib/usePrinterPlay";

export const PRINT_MATERIALS = ["PLA", "PETG", "ABS/ASA", "TPU"] as const;
export type PrintMaterial = (typeof PRINT_MATERIALS)[number];
/** fit: una pieza entra en otra. turn: tapa que gira. thread: rosca, medida en todo el diámetro. hinge: se imprime ya montada. */
export type ClearanceUse = "fit" | "turn" | "thread" | "hinge";

/** Por debajo de esto, con boquilla de 0,4 mm, las piezas suelen quedar pegadas o no entrar (mm). */
const LEAST: Record<PrintMaterial, Record<ClearanceUse, number>> = {
  PLA: { fit: 0.1, turn: 0.15, thread: 0.2, hinge: 0.2 },
  PETG: { fit: 0.15, turn: 0.2, thread: 0.3, hinge: 0.3 },
  "ABS/ASA": { fit: 0.15, turn: 0.2, thread: 0.3, hinge: 0.25 },
  TPU: { fit: 0.25, turn: 0.3, thread: 0.5, hinge: 0.4 },
};
const ROW_USES: Record<string, ClearanceUse> = { snapFitClearance: "fit", dovetailClearance: "fit", hingeClearance: "hinge", clearance: "thread" };
export const clearanceUseOfRow = (id: string): ClearanceUse | null => (Object.hasOwn(ROW_USES, id) ? ROW_USES[id]! : null);

/** La holgura mínima; la medida con la prueba de ajuste (`play`, por lado) manda sobre la del material. */
export const leastClearance = (material: PrintMaterial, use: ClearanceUse, play: number | null) =>
  play !== null && play > 0 ? (use === "thread" ? play * 2 : play) : LEAST[material][use];
export const clearanceTooSmall = (value: number, least: number) => value < least - 1e-6;

const KEY = "trazocube.printMaterial";
const listeners = new Set<() => void>();
let chosen: PrintMaterial | null = null;
function read(): PrintMaterial {
  if (!chosen) {
    try {
      const stored = window.localStorage.getItem(KEY);
      chosen = PRINT_MATERIALS.find((entry) => entry === stored) ?? "PLA";
    } catch {
      chosen = "PLA";
    }
  }
  return chosen;
}
export function choosePrintMaterial(material: PrintMaterial) {
  chosen = material;
  try {
    window.localStorage.setItem(KEY, material);
  } catch {
    // Sin sitio en el navegador: vale hasta cerrar la página.
  }
  listeners.forEach((listener) => listener());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function useClearanceAdvice(use: ClearanceUse | null, value: number) {
  const material = useSyncExternalStore(subscribe, read, () => "PLA" as const);
  const play = usePrinterPlay();
  const least = use ? leastClearance(material, use, play) : 0;
  return { material, least, measured: play !== null && play > 0, small: use !== null && clearanceTooSmall(value, least) };
}
