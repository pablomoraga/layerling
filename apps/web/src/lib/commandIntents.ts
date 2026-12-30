/** [mis-mejoras] El buscador (Ctrl+K) entiende lo que se quiere hacer, no solo el nombre de la herramienta. */
import { searchCommands, searchWords, type SearchableCommand } from "@/lib/commandSearch";

/** Lo que se puede escribir (basta el principio de cada palabra) y las herramientas que lo hacen, la mejor primero. */
const INTENTS: readonly { says: readonly string[]; ids: readonly string[] }[] = [
  { says: ["anillo prueba", "probar rosca", "prueba rosca", "probar tapa", "prueba tapa", "probar cierre", "prueba cierre", "prueba encaje", "probar encaje", "test ring", "test lid", "test thread"], ids: ["lid-coupon", "lid"] },
  { says: ["rosca", "roscar", "tornillo", "tuerca", "thread", "screw"], ids: ["shape-thread", "lid"] },
  { says: ["cortar mitad", "partir", "cortar dos", "dividir", "cortar pieza", "cut half", "cut in two"], ids: ["split"] },
  { says: ["preparar imprimir", "listo imprimir", "puedo imprimir", "revisar impresion", "antes imprimir", "ready print", "prepare print"], ids: ["print-check", "drop", "layer-check", "export"] },
  { says: ["encaj", "holgura", "entra", "choca", "tolerancia", "do fit", "collide"], ids: ["clearance-check", "lid", "shape-dovetail"] },
  { says: ["tapa", "cerrar caja", "tapar", "close box"], ids: ["lid", "lid-coupon"] },
  { says: ["hacer caja", "hueco", "hueca", "ahuecar", "vaciar", "make box"], ids: ["hollow"] },
  { says: ["agujero", "agujerear", "perforar", "taladrar", "quitar material", "make hole", "drill"], ids: ["group", "punch"] },
  { says: ["unir", "juntar", "pegar piezas", "join"], ids: ["group"] },
  { says: ["redonde", "suavizar bordes", "suavizar esquinas", "round edges"], ids: ["fillet"] },
  { says: ["repetir", "patron", "varias copias", "en circulo", "repeat"], ids: ["array", "duplicate"] },
  { says: ["centrar", "alinear", "poner recto", "line up"], ids: ["align", "center"] },
  { says: ["apoyar", "tocar suelo", "bajar suelo", "poner suelo", "put down"], ids: ["drop"] },
  { says: ["escribir", "poner nombre", "poner texto", "letras", "write name"], ids: ["shape-text"] },
  { says: ["dibujar", "boceto", "draw"], ids: ["mode-sketch"] },
  { says: ["bisagra", "hinge"], ids: ["shape-hinge", "lid"] },
  { says: ["separar piezas", "ver montaje", "ver dentro", "despiece", "see inside"], ids: ["exploded-view"] },
  { says: ["guardar stl", "sacar archivo", "descargar", "imprimir", "enviar impresora", "print"], ids: ["export", "print-check"] },
];
const FILLER = new Set(searchWords("a al la el los las lo un una uno unos unas de del en con para por que se me mi y o quiero necesito puedo como hacer hazme crear poner the an to of in for my i want how make do"));

const meant = (query: string) => {
  const typed = searchWords(query);
  // Todas las palabras de la frase, en cualquier orden; las más concretas (con más palabras) van antes.
  return INTENTS.map((intent, place) => ({
    ids: intent.ids, place,
    score: Math.max(0, ...intent.says.map((phrase) => {
      const words = searchWords(phrase);
      return words.every((word) => typed.some((entry) => entry.startsWith(word))) ? words.length : 0;
    })),
  })).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score || a.place - b.place).flatMap((entry) => entry.ids);
};

export function searchByIntent<T extends SearchableCommand & { id: string }>(commands: readonly T[], query: string): T[] {
  const byId = new Map(commands.map((command) => [command.id, command]));
  const first = [...new Set(meant(query))].flatMap((id) => byId.get(id) ?? []);
  let named = searchCommands(commands, query);
  if (!named.length) {
    const rest = query.split(/\s+/).filter((word) => !searchWords(word).every((entry) => FILLER.has(entry))).join(" ");
    if (rest && rest !== query) named = searchCommands(commands, rest);
  }
  // Un nombre escrito tal cual sigue saliendo el primero.
  const typed = searchWords(query).join(" ");
  const exact = named.filter((command) => searchWords(command.label).join(" ") === typed);
  return [...new Set([...exact, ...first, ...named])];
}
