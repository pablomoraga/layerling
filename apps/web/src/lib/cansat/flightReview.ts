/** [mis-mejoras] «¿Listo para volar?»: lo que el programa puede medir y lo que solo puede comprobar el equipo. */
import type { Language } from "@/lib/i18n";
import type { EnvelopeCheck } from "@/lib/cansat/cansatRules";

export type FlightState = "ok" | "bad" | "todo";
export type FlightItem = { id: string; state: FlightState; manual: boolean };

export const FLIGHT_MANUAL = ["closure", "anchor", "chute", "battery", "switch", "radio", "shake"] as const;
export type FlightManual = (typeof FLIGHT_MANUAL)[number];

export function flightReview(input: {
  envelope: EnvelopeCheck | null;
  /** Null while the printed volume is being worked out, or could not be. */
  mass: "ok" | "light" | "heavy" | null;
  hasLid: boolean;
  hasCords: boolean;
  done: readonly string[];
}): { items: FlightItem[]; state: FlightState; left: number } {
  const items: FlightItem[] = [
    { id: "size", manual: false, state: input.envelope ? (input.envelope.fitsWithProtrusions ? "ok" : "bad") : "todo" },
    { id: "mass", manual: false, state: input.envelope && input.mass ? (input.mass === "ok" ? "ok" : "bad") : "todo" },
    { id: "lid", manual: false, state: input.hasLid ? "ok" : "todo" },
    { id: "cords", manual: false, state: input.hasCords ? "ok" : "todo" },
    ...FLIGHT_MANUAL.map((id): FlightItem => ({ id, manual: true, state: input.done.includes(id) ? "ok" : "todo" })),
  ];
  const left = items.filter((item) => item.state !== "ok").length;
  return { items, left, state: items.some((item) => item.state === "bad") ? "bad" : left ? "todo" : "ok" };
}

const ES = {
  title: "¿Listo para volar?",
  ok: "Todo comprobado. Repásalo con las bases antes del lanzamiento.",
  bad: "Todavía no: hay algo fuera de las reglas.",
  todo: "Faltan {n} comprobaciones.",
  measured: "Lo mide el programa",
  manual: "Lo compruebas tú",
  size: "Cabe en Ø66 × 115 mm, con 45 mm como máximo por fuera",
  mass: "Pesa entre 300 y 350 g",
  lid: "Tiene tapa superior",
  cords: "La tapa tiene pasos para las cuerdas",
  closure: "El anillo de prueba del cierre encaja y no se abre solo",
  anchor: "El anclaje del paracaídas aguanta 50 N (5,1 kg colgados)",
  chute: "El paracaídas cae entre 8 y 12 m/s",
  battery: "Las pilas duran 4 h, se cambian fácil y no son LiPo",
  switch: "El interruptor se alcanza desde fuera",
  radio: "La radio se puede encender y apagar, y usa vuestra frecuencia",
  shake: "Nada se suelta al agitarlo, ni con la tapa hacia abajo",
};
const EN: typeof ES = {
  title: "Ready to fly?",
  ok: "Everything checked. Go through the rules once more before launch.",
  bad: "Not yet: something is outside the rules.",
  todo: "{n} checks left.",
  measured: "Measured for you",
  manual: "For you to check",
  size: "Fits in Ø66 × 115 mm, with 45 mm outside at most",
  mass: "Weighs between 300 and 350 g",
  lid: "Has a top lid",
  cords: "The lid has holes for the cords",
  closure: "The closure's test ring fits and does not open by itself",
  anchor: "The parachute anchor holds 50 N (5.1 kg hung from it)",
  chute: "The parachute descends at 8 to 12 m/s",
  battery: "The batteries last 4 h, are easy to change and are not LiPo",
  switch: "The switch can be reached from outside",
  radio: "The radio can be switched on and off and uses your frequency",
  shake: "Nothing comes loose when shaken, even with the lid down",
};
export const flightText = (language: Language) => (language === "es" ? ES : EN);
