/** [mis-mejoras] Seis proyectos más de la Academia, para las herramientas que los cinco primeros no usan. */
import { allShapes, type AcademyContext, type AcademyProject, type AcademyStep } from "@/lib/academy/academyCourse";
import type { WorkplaneShape } from "@/types/layerling";

const any = (c: AcademyContext, test: (s: WorkplaneShape) => boolean) => allShapes(c.shapes).some(test);
const inside = (s: WorkplaneShape) => allShapes(s.groupedShapes ?? []);
const treated = (s: WorkplaneShape, kind: string) => Boolean(s.edgeTreatments?.some((entry) => entry.kind === kind));
const flatBar = (s: WorkplaneShape) => (s.kind === "box" || s.kind === "roundedBox") && !s.hole && Math.max(s.width, s.depth) >= 80 && s.height >= 6;
/** Copias iguales: la misma forma con las mismas medidas. */
const alike = (shapes: readonly WorkplaneShape[]) => {
  const seen = new Map<string, number>();
  for (const s of shapes) {
    const key = `${s.kind} ${Boolean(s.hole)} ${[s.width, s.depth, s.height].map((v) => Math.round(v * 10)).join(" ")}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return Math.max(0, ...seen.values());
};

export const moreChecks = {
  disc: (c: AcademyContext) => any(c, (s) => s.kind === "cylinder" && !s.hole && s.width >= 50 && s.height <= 15),
  hole: (c: AcademyContext) => any(c, (s) => s.kind === "cylinder" && Boolean(s.hole)),
  holeRing: (c: AcademyContext) => alike(allShapes(c.shapes).filter((s) => s.hole)) >= 5,
  drilledWheel: (c: AcademyContext) => any(c, (s) => !s.hole && s.groupOperation === "group" && inside(s).filter((part) => part.hole).length >= 5),
  textured: (c: AcademyContext) => any(c, (s) => Boolean(s.surfaceTexture || s.surfaceTextureLayers?.length || treated(s, "surfaceTexture"))),
  bar: (c: AcademyContext) => any(c, flatBar),
  rounded: (c: AcademyContext) => any(c, (s) => (s.cornerFillet ?? 0) >= 5 || treated(s, "fillet")),
  links: (c: AcademyContext) => any(c, (s) => s.groupOperation === "bundle" && inside(s).filter((part) => part.kind === "mesh").length >= 3),
  linkColours: (c: AcademyContext) => any(c, (s) => s.groupOperation === "bundle" && new Set(inside(s).map((part) => part.color.toLowerCase())).size >= 2),
  twoBalls: (c: AcademyContext) => allShapes(c.shapes).filter((s) => s.kind === "sphere").length >= 2,
  bothDown: (c: AcademyContext) => c.shapes.filter((s) => s.kind === "mesh").length >= 2 && c.shapes.every((s) => Math.abs(s.elevation ?? 0) < 0.5),
  painted: (c: AcademyContext) => any(c, (s) => Boolean(s.paint?.length)),
  heart: (c: AcademyContext) => any(c, (s) => s.kind === "heart" || s.kind === "star"),
  twoOutlines: (c: AcademyContext) => allShapes(c.shapes).filter((s) => s.kind === "heart" || s.kind === "star").length >= 2,
  cutter: (c: AcademyContext) => any(c, (s) => s.groupOperation === "bundle" && inside(s).some((part) => part.id.startsWith("cutter"))),
  mold: (c: AcademyContext) => any(c, (s) => Boolean(s.moldOf)),
  plate: (c: AcademyContext) => any(c, (s) => (s.kind === "box" || s.kind === "roundedBox") && !s.hole && Math.max(s.width, s.depth) >= 50 && s.height <= 8),
  fused: (c: AcademyContext) => any(c, (s) => s.groupOperation === "blend"),
  mounting: (c: AcademyContext) => any(c, (s) => inside(s).filter((part) => part.hole).length >= 2),
  vase: (c: AcademyContext) => any(c, (s) => s.kind === "vase"),
  halves: (c: AcademyContext) => c.shapes.filter((s) => s.kind === "mesh" || s.groupOperation === "bundle").length >= 2,
  board: (c: AcademyContext) => c.shapes.some((s) => s.id.startsWith("sbc-board")) && any(c, (s) => Boolean(s.lidFor)),
  hull: (c: AcademyContext) => any(c, (s) => s.groupOperation === "hull"),
};

const k = moreChecks;
type Words = [title: string, text: string];
type StepPlan = { id: string; keys?: string[]; check?: AcademyStep["check"]; es: Words; en: Words };
type Plan = { id: string; emoji: string; minutes: number; es: [title: string, goal: string, learns: string]; en: [title: string, goal: string, learns: string]; steps: StepPlan[] };

const PLANS: Plan[] = [
  {
    id: "wheel", emoji: "🛞", minutes: 6,
    es: ["Rueda para un robot", "Una rueda ligera con agujeros repartidos y dibujo que agarra, para un robot o un coche.", "patrón en círculo, orificios, textura, posición, centrar"],
    en: ["Wheel for a robot", "A light wheel with evenly spaced holes and a tread that grips, for a robot or a car.", "circular pattern, holes, surface texture, centring"],
    steps: [
      { id: "disc", check: k.disc, es: ["Haz el disco", "Añade un cilindro y pon Diámetro 65 y Altura 10 mm. Después, en el menú «Organizar», pulsa «Centrar en el plano de trabajo»."], en: ["Make the disc", "Add a cylinder and set Diameter 65 and Height 10 mm. Then, in the “Arrange” menu, use “Center on workplane”."] },
      { id: "tread", keys: ["Ctrl+K"], check: k.textured, es: ["Dale agarre", "Con el disco seleccionado, pulsa Ctrl+K, escribe «Textura de superficie», elige un dibujo y pulsa «Aplicar textura»."], en: ["Give it grip", "With the disc selected, press Ctrl+K, type “Surface texture”, choose a pattern and apply it."] },
      { id: "hole", keys: ["H"], check: k.hole, es: ["Un agujero", "Añade otro cilindro, con Diámetro 12 y Altura 20, y pulsa H para hacerlo orificio. En «Posición», pon X 20 e Y 0."], en: ["One hole", "Add another cylinder, Diameter 12 and Height 20, and press H to make it a hole. Under “Position”, set X 20 and Y 0."] },
      { id: "ring", check: k.holeRing, es: ["Repártelo en círculo", "Con el orificio seleccionado, pulsa «Patrón» en el grupo «Reflejo y patrón». Elige «Círculo», pon 6 en Cantidad y pulsa «Crear»."], en: ["Spread it in a circle", "With the hole selected, use “Pattern” in the “Mirror & pattern” group. Choose “Circle”, set the count to 6 and create it."] },
      { id: "group", keys: ["Ctrl+A", "Ctrl+G"], check: k.drilledWheel, es: ["Agujerea la rueda", "Añade en el centro otro orificio del tamaño de tu eje, selecciona todo y agrupa."], en: ["Drill the wheel", "Add one more hole in the middle, the size of your axle, select everything and group."] },
    ],
  },
  {
    id: "caterpillar", emoji: "🐛", minutes: 5,
    es: ["Oruga articulada", "Un juguete que se imprime ya montado y se mueve al sacarlo de la impresora.", "articulaciones flexi, colores por partes, comprobar impresión"],
    en: ["Bendy caterpillar", "A toy that prints already assembled and moves as soon as it leaves the printer.", "flexi joints, colours of the parts, print check"],
    steps: [
      { id: "bar", check: k.bar, es: ["El cuerpo", "Añade una caja y pon Longitud 120, Anchura 25 y Altura 10 mm."], en: ["The body", "Add a box and set Length 120, Width 25 and Height 10 mm."] },
      { id: "round", check: k.rounded, es: ["Redondea los extremos", "En «Propiedades», pon 10 mm en «Radio de esquina»."], en: ["Round the ends", "Under “Properties”, set the corner radius to 10 mm."] },
      { id: "flexi", keys: ["Ctrl+K"], check: k.links, es: ["Hazla flexible", "Pulsa Ctrl+K, escribe «Articulaciones flexi» y pulsa «Crear eslabones». Cada corte lleva dentro una articulación que gira."], en: ["Make it bend", "Press Ctrl+K, type “Flexi joints” and make the links. Each cut holds a joint that turns."] },
      { id: "colours", check: k.linkColours, es: ["Dale colores", "En el panel de la derecha, «Colores de las partes», haz clic en el color de un eslabón y cámbialo. Repite con los que quieras."], en: ["Give it colours", "In the panel on the right, under the colours of the parts, click the colour of a link and change it. Repeat with as many as you like."] },
      { id: "print", keys: ["Ctrl+K"], es: ["Comprueba la impresión", "Pulsa Ctrl+K y escribe «Comprobar impresión»: te avisa de lo que saldría mal antes de gastar filamento."], en: ["Check the print", "Press Ctrl+K and type “Print check”: it tells you what would go wrong before you use any filament."] },
    ],
  },
  {
    id: "cookie", emoji: "🍪", minutes: 4,
    es: ["Cortador de galletas y molde", "Un cortador con tu forma y un molde a juego para colar jabón o escayola, del mismo dibujo.", "formas decorativas, duplicar, cortador de galletas, molde y matriz"],
    en: ["Cookie cutter and mould", "A cutter in your own shape and a matching mould for soap or plaster, both from one outline.", "decorative shapes, duplicate, cookie cutter, mould and die"],
    steps: [
      { id: "shape", check: k.heart, es: ["Elige la silueta", "Añade un corazón o una estrella y dale 60 × 60 mm y 10 mm de alto."], en: ["Choose the outline", "Add a heart or a star, 60 × 60 mm and 10 mm high."] },
      { id: "copy", keys: ["Ctrl+D"], check: k.twoOutlines, es: ["Guarda una copia", "Duplícala con Ctrl+D y sepárala: una será el cortador y la otra el molde."], en: ["Keep a copy", "Duplicate it with Ctrl+D and move it aside: one becomes the cutter, the other the mould."] },
      { id: "cutter", keys: ["Ctrl+K"], check: k.cutter, es: ["Haz el cortador", "Con una seleccionada, pulsa Ctrl+K, escribe «Cortador de galletas» y pulsa «Crear cortador»."], en: ["Make the cutter", "With one selected, press Ctrl+K, type “Cookie cutter” and make it."] },
      { id: "mold", keys: ["Ctrl+K"], check: k.mold, es: ["Haz el molde", "Selecciona la otra, pulsa Ctrl+K, escribe «Molde y matriz» y pulsa «Crear». El original no cambia."], en: ["Make the mould", "Select the other one, press Ctrl+K, type “Mold & die” and create it. The original does not change."] },
    ],
  },
  {
    id: "hook", emoji: "🪝", minutes: 6,
    es: ["Percha de pared", "Una percha resistente, con el brazo fundido a la placa y agujeros para tornillos.", "posición exacta, envolvente, fundir, orificios de montaje"],
    en: ["Wall hook", "A strong hook with its arm fused into the plate and holes for the screws.", "exact position, hull, blend, mounting holes"],
    steps: [
      { id: "plate", check: k.plate, es: ["La placa", "Añade una caja de 60 × 60 mm y 6 mm de alto. En el menú «Organizar», céntrala en el plano de trabajo."], en: ["The plate", "Add a box 60 × 60 mm and 6 mm high. In the “Arrange” menu, centre it on the workplane."] },
      { id: "ball", keys: ["Ctrl+D"], check: k.twoBalls, es: ["Los extremos del brazo", "Añade una esfera de 16 mm y, en «Posición», pon X 0, Y 0 y Z 3. Duplícala con Ctrl+D y pon la copia en X 12, Y 0 y Z 38."], en: ["The ends of the arm", "Add a 16 mm sphere and, under “Position”, set X 0, Y 0 and Z 3. Duplicate it with Ctrl+D and put the copy at X 12, Y 0 and Z 38."] },
      { id: "arm", keys: ["Shift+Click", "Ctrl+K"], check: k.hull, es: ["Une las dos", "Selecciona las dos esferas (Mayús + clic) y usa «Envolvente», en el grupo «Combinar»: se convierten en un brazo inclinado."], en: ["Join them", "Select both spheres (Shift + click) and use “Hull”, in the “Combine” group: they become a slanted arm."] },
      { id: "fuse", keys: ["Ctrl+K"], check: k.fused, es: ["Fúndelo con la placa", "Selecciona brazo y placa y usa «Fundir», también en «Combinar»: la unión queda redondeada y aguanta más."], en: ["Fuse it to the plate", "Select the arm and the plate and use “Blend”, also in “Combine”: the joint is rounded and holds more."] },
      { id: "mount", keys: ["Ctrl+K"], check: k.mounting, es: ["Agujeros para tornillos", "Pulsa Ctrl+K, escribe «Patrón de orificios», haz clic en la cara de la placa, elige «Orificios de montaje» y pulsa «Crear»."], en: ["Screw holes", "Press Ctrl+K, type “Hole pattern”, click the face of the plate, choose “Mounting holes” and create them."] },
    ],
  },
  {
    id: "vase", emoji: "🏺", minutes: 6,
    es: ["Jarrón grande en dos partes", "Un jarrón decorado, más alto que tu impresora, que se imprime partido y encaja.", "jarrón, pintar, dividir, conectores, vista explosionada, apoyar en el plano"],
    en: ["Tall vase in two parts", "A decorated vase, taller than your printer, printed in two parts that fit together.", "vase, painting, split, connectors, exploded view, drop to workplane"],
    steps: [
      { id: "vase", keys: ["Ctrl+K"], check: k.vase, es: ["Crea el jarrón", "Pulsa Ctrl+K, escribe «Jarrón» y colócalo. Cambia su perfil en el panel de la derecha."], en: ["Make the vase", "Press Ctrl+K, type “Vase” and place it. Change its profile in the panel on the right."] },
      { id: "band", keys: ["Ctrl+K"], check: k.painted, es: ["Píntale una franja", "Pulsa Ctrl+K, escribe «Pintar», elige «Franja» y un color, y haz clic en el jarrón. Termina con «Listo»."], en: ["Paint a band", "Press Ctrl+K, type “Paint”, choose “Height band” and a colour, and click the vase. Finish with “Done”."] },
      { id: "split", keys: ["Ctrl+K"], check: k.halves, es: ["Pártelo", "Pulsa Ctrl+K y escribe «Dividir». El corte ya sale a media altura: elige «Tetones» como conector y pulsa «Dividir modelo»."], en: ["Split it", "Press Ctrl+K and type “Split”. The cut is already at half height: choose “Plugs” as the connector and split the model."] },
      { id: "exploded", keys: ["Ctrl+K"], es: ["Mira cómo encaja", "Pulsa Ctrl+K, escribe «Vista explosionada» y mueve el deslizador para ver las dos partes."], en: ["See how it fits", "Press Ctrl+K, type “Exploded view” and move the slider to see both parts."] },
      { id: "flat", keys: ["D"], check: k.bothDown, es: ["Prepáralas para imprimir", "Selecciona la mitad de arriba, muévela a un lado y pulsa D: baja hasta apoyarse en el plano."], en: ["Get them ready to print", "Select the upper half, move it aside and press D: it drops onto the workplane."] },
    ],
  },
  {
    id: "boardcase", emoji: "🔌", minutes: 5,
    es: ["Caja para una placa", "Una caja a la medida de una placa electrónica, comprobada antes de imprimir.", "electrónica, plantillas, holguras, vista explosionada, análisis de impresión"],
    en: ["Case for a board", "A case made to fit an electronics board, checked before you print it.", "electronics, templates, clearance, exploded view, print analysis"],
    steps: [
      { id: "board", es: ["Elige la placa", "Abre la pestaña «Electrónica» y pulsa «Caja» en la placa que tengas: las medidas ya vienen puestas."], en: ["Choose the board", "Open the “Electronics” tab and press “Box” on the board you have: the sizes are already filled in."] },
      { id: "case", check: k.board, es: ["Crea la caja", "Marca «Con la placa montada dentro», pulsa «Crear» y espera a que termine: salen la caja, su tapa y la placa en su sitio."], en: ["Make the case", "Tick “With the board fitted inside”, press “Create” and wait for it to finish: you get the case, its lid and the board in place."] },
      { id: "clearance", keys: ["Ctrl+K"], es: ["Comprueba las holguras", "Haz clic en un sitio vacío para no tener nada seleccionado, pulsa Ctrl+K y escribe «Comprobar holguras»: mide el hueco entre las piezas para que encajen sin forzar."], en: ["Check the clearance", "Click an empty spot so nothing is selected, press Ctrl+K and type “Check clearance”: it measures the gap between parts so they fit without force."] },
      { id: "exploded", keys: ["Ctrl+K"], es: ["Enseña el montaje", "Pulsa Ctrl+K, escribe «Vista explosionada», separa las piezas y pulsa «Guardar imagen» para tu memoria."], en: ["Show the assembly", "Press Ctrl+K, type “Exploded view”, move the parts apart and press “Save picture” for your report."] },
      { id: "layers", keys: ["Ctrl+K"], es: ["Revisa las capas", "Pulsa Ctrl+K y escribe «Análisis de impresión» para ver la pieza capa a capa."], en: ["Look at the layers", "Press Ctrl+K and type “Print analysis” to see the part layer by layer."] },
    ],
  },
];

export const moreProjects = (language: "es" | "en"): AcademyProject[] => PLANS.map(({ id, emoji, minutes, steps, ...words }) => {
  const [title, goal, learns] = words[language];
  return { id, emoji, minutes, title, goal, learns, steps: steps.map(({ id: step, keys, check, ...said }) => ({ id: step, title: said[language][0], text: said[language][1], ...(keys ? { keys } : {}), ...(check ? { check } : {}) })) };
});
