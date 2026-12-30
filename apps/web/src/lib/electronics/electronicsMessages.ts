/** [mis-mejoras] Textos del panel Electrónica, en español e inglés (véase cansatMessages.ts). */
import type { Language } from "@/lib/i18n";

const ES = {
  title: "Electrónica",
  hint: "Placas y sensores a tamaño real, con su masa",
  close: "Cerrar electrónica",
  intro: "Pulsa Añadir para poner la pieza a tamaño real. Con Caja, layerling prepara una a su medida.",
  boards: "Placas Keyestudio", sensors: "Sensores Keyestudio", others: "Otras placas",
  add: "Añadir", box: "Caja",
  addLabel: "Añadir {name}", boxLabel: "Hacer una caja para {name}",
  adding: "Añadiendo {name}.",
  added: "{name} está en el plano de trabajo.",
  failed: "No se ha podido añadir: {reason}",
  about: "unos {value} g", exact: "{value} g",
  total: "En este diseño: {count} con masa conocida, {value} g.",
  totalUnknown: "Hay {count} más sin masa conocida.",
  bothEnds: "Tiene conectores en los dos extremos: para meterla, deja 7 mm o más de espacio alrededor.",
  note: "Medidas y masas de Keyestudio cuando las publica; «unos» indica una estimación. Mide y pesa tu pieza antes de imprimir o de volar.",
  useMass: "Usar la masa de las placas del diseño ({value} g)",
};
const EN: typeof ES = {
  title: "Electronics",
  hint: "Boards and sensors at real size, with their mass",
  close: "Close electronics",
  intro: "Press Add to place the part at real size. With Box, layerling prepares one made to measure.",
  boards: "Keyestudio boards", sensors: "Keyestudio sensors", others: "Other boards",
  add: "Add", box: "Box",
  addLabel: "Add {name}", boxLabel: "Make a box for {name}",
  adding: "Adding {name}.",
  added: "{name} is on the workplane.",
  failed: "Could not add it: {reason}",
  about: "about {value} g", exact: "{value} g",
  total: "In this design: {count} with a known mass, {value} g.",
  totalUnknown: "{count} more have no known mass.",
  bothEnds: "It has connectors at both ends: to fit it in, leave 7 mm or more around it.",
  note: "Sizes and masses are Keyestudio's where it gives them; “about” marks an estimate. Measure and weigh your part before printing or flying.",
  useMass: "Use the mass of the boards in the design ({value} g)",
};
export const electronicsText = (language: Language) => (language === "es" ? ES : EN);
