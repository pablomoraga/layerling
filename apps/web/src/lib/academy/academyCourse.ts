/**
 * [mis-mejoras] Academia: un tutorial práctico de once proyectos útiles que recorren las herramientas de layerling.
 * Cada paso dice qué hacer y, cuando se puede, comprueba solo en el diseño que ya está hecho; los demás se marcan a
 * mano. Español e inglés; el resto de idiomas usa el inglés.
 */
import type { Language } from "@/lib/i18n";
import { moreProjects } from "@/lib/academy/moreProjects";
import type { WorkplaneShape } from "@/types/layerling";

/** Lo que las comprobaciones miran: los cuerpos que se han creado desde que empezó el proyecto, y el editor. */
export type AcademyContext = {
  shapes: readonly WorkplaneShape[];
  mode: "geometry" | "sketch";
  cansatOpen: boolean;
};

export type AcademyStep = {
  id: string;
  title: string;
  /** Qué hacer, en una o dos frases. */
  text: string;
  /** Teclas o dónde está la herramienta. */
  keys?: string[];
  /** Sin comprobación, el paso se marca a mano con «Hecho». */
  check?: (ctx: AcademyContext) => boolean;
};

export type AcademyProject = {
  id: string;
  emoji: string;
  title: string;
  goal: string;
  /** Las herramientas que se aprenden, para la tarjeta del proyecto. */
  learns: string;
  minutes: number;
  steps: AcademyStep[];
};

/* ------------------------------------------------------------------ comprobaciones */

/** Todos los cuerpos, también los que están dentro de grupos. */
export function allShapes(shapes: readonly WorkplaneShape[]): WorkplaneShape[] {
  const out: WorkplaneShape[] = [];
  const walk = (list: readonly WorkplaneShape[]) => {
    for (const shape of list) {
      out.push(shape);
      if (shape.groupedShapes?.length) walk(shape.groupedShapes);
    }
  };
  walk(shapes);
  return out;
}

const dims = (s: WorkplaneShape) => [s.width, s.depth, s.height].map((v) => Number(v) || 0).sort((a, b) => a - b);
const isGroup = (s: WorkplaneShape) => Boolean(s.groupedShapes?.length) && s.groupOperation !== "bundle";
const treated = (s: WorkplaneShape, kinds: string[]) => Boolean(s.edgeTreatments?.some((e) => kinds.includes(e.kind)));
const any = (ctx: AcademyContext, test: (s: WorkplaneShape) => boolean) => allShapes(ctx.shapes).some(test);
const count = (ctx: AcademyContext, test: (s: WorkplaneShape) => boolean) => allShapes(ctx.shapes).filter(test).length;
const groupHolding = (s: WorkplaneShape, test: (part: WorkplaneShape) => boolean) =>
  isGroup(s) && allShapes(s.groupedShapes ?? []).some(test);
const solidBox = (s: WorkplaneShape) => (s.kind === "box" || s.kind === "roundedBox") && !s.hole;
const turned = (s: WorkplaneShape) => Boolean(s.rotation || s.rotationX || s.rotationZ);
const mirrored = (s: WorkplaneShape) => Boolean(s.mirrorX || s.mirrorY || s.mirrorZ);
const lidType = (s: WorkplaneShape) => (s.lidFor?.options as { type?: string } | undefined)?.type;

export const academyChecks = {
  box: (c: AcademyContext) => any(c, solidBox),
  plate: (c: AcademyContext) => any(c, (s) => solidBox(s) && dims(s)[2] >= 40 && dims(s)[0] <= 5),
  holeCylinder: (c: AcademyContext) => any(c, (s) => s.kind === "cylinder" && Boolean(s.hole)),
  text: (c: AcademyContext) => any(c, (s) => s.kind === "text"),
  textRaised: (c: AcademyContext) => any(c, (s) => s.kind === "text" && (s.elevation ?? 0) >= 1.5),
  textColour: (c: AcademyContext) => {
    const texts = allShapes(c.shapes).filter((s) => s.kind === "text");
    const boxes = allShapes(c.shapes).filter(solidBox);
    return texts.some((t) => boxes.some((b) => b.color.toLowerCase() !== t.color.toLowerCase()));
  },
  groupWithHole: (c: AcademyContext) => any(c, (s) => groupHolding(s, (part) => Boolean(part.hole))),
  multicolor: (c: AcademyContext) => any(c, (s) => isGroup(s) && s.multicolor === true),
  bigCylinder: (c: AcademyContext) => any(c, (s) => s.kind === "cylinder" && !s.hole && dims(s)[2] >= 30),
  shelled: (c: AcademyContext) => any(c, (s) => treated(s, ["shell"]) || s.kind === "tube" || (s.kind === "vase" && s.vase?.body === "hohl")),
  threadedLid: (c: AcademyContext) => any(c, (s) => lidType(s) === "screwIn"),
  edgeTreated: (c: AcademyContext) => any(c, (s) => treated(s, ["fillet", "chamfer", "chamfillet"])),
  sketchMode: (c: AcademyContext) => c.mode === "sketch",
  extruded: (c: AcademyContext) => c.mode === "geometry" && any(c, (s) => s.kind === "sketch"),
  filleted: (c: AcademyContext) => any(c, (s) => treated(s, ["fillet"])),
  mirrored: (c: AcademyContext) => any(c, mirrored),
  turned: (c: AcademyContext) => any(c, turned),
  sketchWithHole: (c: AcademyContext) =>
    any(c, (s) => groupHolding(s, (part) => Boolean(part.hole)) && groupHolding(s, (part) => part.kind === "sketch")),
  gridfinity: (c: AcademyContext) => any(c, (s) => s.kind === "gridfinity"),
  compartments: (c: AcademyContext) =>
    any(c, (s) => s.kind === "gridfinity" && ((s.gridfinityCompartmentsX ?? 1) > 1 || (s.gridfinityCompartmentsZ ?? 1) > 1)),
  label: (c: AcademyContext) =>
    any(c, (s) => s.kind === "gridfinity" && Boolean(s.gridfinityLabelBack || s.gridfinityLabelFront || s.gridfinityLabelLeft || s.gridfinityLabelRight)),
  twoBins: (c: AcademyContext) => count(c, (s) => s.kind === "gridfinity") >= 2,
  binColours: (c: AcademyContext) => new Set(allShapes(c.shapes).filter((s) => s.kind === "gridfinity").map((s) => s.color.toLowerCase())).size >= 2,
  locked: (c: AcademyContext) => any(c, (s) => Boolean(s.locked)),
  cansatOpen: (c: AcademyContext) => c.cansatOpen,
  cansatVolume: (c: AcademyContext) => any(c, (s) => Boolean(s.cansatGuide)),
  cansatCan: (c: AcademyContext) => any(c, (s) => s.cansatRole === "can"),
  cansatLid: (c: AcademyContext) => any(c, (s) => Boolean(s.lidFor)),
  cansatRing: (c: AcademyContext) => any(c, (s) => s.cansatRole === "cord"),
};

const k = academyChecks;

/* ------------------------------------------------------------------ textos */

type CourseText = {
  button: string;
  buttonHint: string;
  title: string;
  subtitle: string;
  close: string;
  start: string;
  continue: string;
  again: string;
  back: string;
  done: string;
  doneHint: string;
  auto: string;
  skip: string;
  stepOf: string;
  finished: string;
  finishedText: string;
  learns: string;
  minutes: string;
  newDesignHint: string;
  progress: string;
  projects: AcademyProject[];
};

const ES: CourseText = {
  button: "Academia",
  buttonHint: "Tutorial práctico: aprende las herramientas haciendo once proyectos útiles",
  title: "Academia TrazoCube",
  subtitle: "Aprende haciendo: once proyectos cortos y útiles. Cada paso se marca solo cuando lo haces.",
  close: "Cerrar la Academia",
  start: "Empezar",
  continue: "Seguir",
  again: "Repetir",
  back: "Proyectos",
  done: "Hecho",
  doneHint: "Márcalo cuando lo hayas hecho",
  auto: "Se marca solo al hacerlo",
  skip: "Saltar",
  stepOf: "Paso {n} de {total}",
  finished: "¡Proyecto terminado!",
  finishedText: "Has ganado la medalla. Sigue con el siguiente proyecto para aprender más herramientas.",
  learns: "Aprendes",
  minutes: "{n} min",
  newDesignHint: "Consejo: empieza cada proyecto en un diseño nuevo. Solo cuenta lo que hagas desde que pulsas «Empezar».",
  progress: "{done} de {total} proyectos",
  projects: [
    {
      id: "keychain",
      emoji: "🔑",
      title: "Llavero con tu nombre",
      goal: "Una placa con tu nombre en relieve y un agujero para la anilla, lista para imprimir.",
      learns: "formas, medidas, huecos, texto, colores, alinear, agrupar, exportar",
      minutes: 5,
      steps: [
        { id: "box", title: "Añade una caja", text: "En la cinta, grupo «Formas», elige «Caja» y haz clic en el plano de trabajo.", check: k.box },
        { id: "plate", title: "Conviértela en placa", text: "Con la caja seleccionada, escribe en el panel de la derecha Longitud 50, Anchura 20 y Altura 3 mm (o en las cotas de la vista; Q las muestra).", keys: ["Q"], check: k.plate },
        { id: "hole", title: "Haz el agujero", text: "Añade un cilindro de 5 × 5 mm cerca de un extremo y conviértelo en hueco con H.", keys: ["H"], check: k.holeCylinder },
        { id: "text", title: "Escribe tu nombre", text: "Añade la forma «Texto» y escribe tu nombre en sus ajustes (panel de la derecha).", check: k.text },
        { id: "raise", title: "Súbelo sobre la placa", text: "Sube el texto para que quede encima de la placa (elevación 3 mm), o pulsa D y luego C para apoyarlo en la cara de arriba.", keys: ["D", "C"], check: k.textRaised },
        { id: "colour", title: "Dale otro color", text: "Con el texto seleccionado, elige un color distinto al de la placa en el panel de la derecha.", check: k.textColour },
        { id: "align", title: "Céntralo", text: "Selecciona placa y texto (Mayús + clic) y pulsa L para alinearlos al centro.", keys: ["Shift+Click", "L"] },
        { id: "group", title: "Agrúpalo todo", text: "Selecciona todo (Ctrl+A) y agrupa (Ctrl+G): el hueco atraviesa la placa.", keys: ["Ctrl+A", "Ctrl+G"], check: k.groupWithHole },
        { id: "multi", title: "Recupera los colores", text: "Con el grupo seleccionado pulsa Mayús+M: cada parte vuelve a su color.", keys: ["Shift+M"], check: k.multicolor },
        { id: "export", title: "Expórtalo", text: "Pulsa Ctrl+E y guarda el llavero como 3MF (conserva los colores) o STL.", keys: ["Ctrl+E"] },
      ],
    },
    {
      id: "jar",
      emoji: "🫙",
      title: "Bote con tapa de rosca",
      goal: "Un bote hueco con su tapa roscada, para guardar tornillos, especias o lo que quieras.",
      learns: "vaciar, tapas, roscas, aristas, buscar herramientas, colocar, historial",
      minutes: 5,
      steps: [
        { id: "cyl", title: "Añade un cilindro", text: "Añade un cilindro y dale 40 × 40 × 40 mm.", check: k.bigCylinder },
        { id: "shell", title: "Vacíalo", text: "Pulsa Ctrl+K, escribe «Vaciar» y vacía el cilindro con pared de 2 mm, quitando la cara de arriba.", keys: ["Ctrl+K"], check: k.shelled },
        { id: "lid", title: "Crea la tapa de rosca", text: "Pulsa Ctrl+K, escribe «Tapa», elige el tipo de rosca y pulsa «Crear tapa». La rosca se hace a la vez en el bote y en la tapa.", keys: ["Ctrl+K"], check: k.threadedLid },
        { id: "edge", title: "Suaviza un borde", text: "Selecciona la tapa, haz clic en su arista de arriba y pulsa B para redondearla (o Mayús+B para un chaflán).", keys: ["B", "Shift+B"], check: k.edgeTreated },
        { id: "place", title: "Colócalo para imprimir", text: "Mueve la tapa al lado del bote y pulsa D para apoyarla en el plano. Cada pieza debe estar plana sobre la cama.", keys: ["D"] },
        { id: "version", title: "Guarda una versión", text: "Pulsa el botón del árbol junto al cubo de vista y luego «Guardar versión»: podrás volver a este punto cuando quieras." },
      ],
    },
    {
      id: "stand",
      emoji: "📱",
      title: "Soporte para el móvil",
      goal: "Un soporte inclinado con un paso para el cable, dibujado a partir de un boceto.",
      learns: "boceto, extruir, redondear, reflejar, girar, plano de trabajo, agujeros pasantes",
      minutes: 7,
      steps: [
        { id: "sketch", title: "Entra en Boceto", text: "Pulsa la pestaña «Boceto», junto a «Editor 3D».", check: k.sketchMode },
        { id: "draw", title: "Dibuja el perfil y extrúyelo", text: "Con la línea o el polígono dibuja un perfil en forma de L inclinada (unos 80 mm de alto) y pulsa «Extruir boceto» con 70 mm de grosor.", check: k.extruded },
        { id: "fillet", title: "Redondea las aristas", text: "Selecciona el soporte, haz clic en las aristas exteriores y pulsa B.", keys: ["B"], check: k.filleted },
        { id: "mirror", title: "Prueba a reflejarlo", text: "Duplica el soporte (Ctrl+D) y refleja la copia con M. Después borra la que no quieras.", keys: ["Ctrl+D", "M"], check: k.mirrored },
        { id: "rotate", title: "Gíralo", text: "Pulsa R y gira una pieza con el anillo; con Mayús va en pasos finos.", keys: ["R", "Shift+R"], check: k.turned },
        { id: "workplane", title: "Usa el plano de trabajo", text: "Pulsa W y haz clic en la cara de abajo del soporte: lo que añadas ahora se construye sobre esa cara. Alt+W lo devuelve.", keys: ["W", "Alt+W"] },
        { id: "cable", title: "Paso para el cable", text: "Añade un cilindro o una caja como hueco (H) donde va el cable y agrúpalo con el soporte (Ctrl+G).", keys: ["H", "Ctrl+G"], check: k.sketchWithHole },
      ],
    },
    {
      id: "organizer",
      emoji: "🗄️",
      title: "Organizador de cajón",
      goal: "Cajitas Gridfinity con compartimentos y etiquetas, para ordenar cualquier cajón.",
      learns: "formas paramétricas, ajustes, duplicar, colores, alinear, bloquear, ocultar",
      minutes: 5,
      steps: [
        { id: "bin", title: "Añade una caja Gridfinity", text: "Pulsa Ctrl+K, escribe «Gridfinity» y colócala en el plano.", keys: ["Ctrl+K"], check: k.gridfinity },
        { id: "split", title: "Divide en compartimentos", text: "En los ajustes de la derecha, pon 2 o más compartimentos.", check: k.compartments },
        { id: "label", title: "Añade una etiqueta", text: "Activa la repisa para etiqueta en uno de los lados.", check: k.label },
        { id: "copy", title: "Haz otra", text: "Duplica la caja con Ctrl+D (o arrastra con Alt).", keys: ["Ctrl+D"], check: k.twoBins },
        { id: "colour", title: "Distínguelas por color", text: "Pon un color distinto a cada caja.", check: k.binColours },
        { id: "align", title: "Alinéalas", text: "Selecciona las dos y pulsa L para alinearlas en fila.", keys: ["L"] },
        { id: "lock", title: "Bloquea una", text: "Selecciona una caja y bloquéala con Ctrl+L para no moverla por error.", keys: ["Ctrl+L"], check: k.locked },
        { id: "hide", title: "Oculta y muestra", text: "Oculta una caja con Ctrl+H y vuelve a mostrarla con Ctrl+Mayús+H.", keys: ["Ctrl+H", "Ctrl+Shift+H"] },
      ],
    },
    {
      id: "cansat",
      emoji: "🚀",
      title: "Tu primer CanSat",
      goal: "La estructura de un CanSat del desafío ESERO/ESA: lata, tapas y paso de las cuerdas del paracaídas, dentro de las reglas.",
      learns: "pestaña CanSat, volumen, latas, tapas, piezas, reglas, historial",
      minutes: 6,
      steps: [
        { id: "tab", title: "Abre la pestaña CanSat", text: "Pulsa «CanSat», junto a «Boceto». Las herramientas del Editor 3D siguen disponibles.", check: k.cansatOpen },
        { id: "volume", title: "Añade el volumen permitido", text: "En «Volumen de la lata», pulsa «Añadir volumen de la lata»: verás el espacio que puede ocupar tu CanSat.", check: k.cansatVolume },
        { id: "can", title: "Crea la lata", text: "En «Lata y tapas», elige un modelo (lisa, perforada, refresco o jaula) y créala.", check: k.cansatCan },
        { id: "lid", title: "Ponle tapa", text: "Elige el cierre de la tapa superior (rosca, bayoneta, clic, tornillos…) y créala.", check: k.cansatLid },
        { id: "ring", title: "Paracaídas", text: "Debajo de la tapa superior, pulsa «Pasos de cuerda del paracaídas». Las cuerdas se anudan por dentro sobre una arandela.", check: k.cansatRing },
        { id: "rules", title: "Revisa las reglas", text: "Mira la comprobación de reglas del panel: diámetro, altura y masa deben estar en verde." },
        { id: "history", title: "Vuelve atrás sin miedo", text: "Abre el historial (bajo el cubo de vista), pulsa un paso anterior y vuelve al actual: nada se pierde." },
      ],
    },
    ...moreProjects("es"),
  ],
};

const EN: CourseText = {
  button: "Academy",
  buttonHint: "Hands-on tutorial: learn the tools by making eleven useful projects",
  title: "TrazoCube Academy",
  subtitle: "Learn by doing: eleven short, useful projects. Each step ticks itself off when you do it.",
  close: "Close the Academy",
  start: "Start",
  continue: "Continue",
  again: "Repeat",
  back: "Projects",
  done: "Done",
  doneHint: "Tick it when you have done it",
  auto: "Ticks itself when you do it",
  skip: "Skip",
  stepOf: "Step {n} of {total}",
  finished: "Project finished!",
  finishedText: "You earned the medal. Go on with the next project to learn more tools.",
  learns: "You learn",
  minutes: "{n} min",
  newDesignHint: "Tip: start each project in a new design. Only what you do after pressing «Start» counts.",
  progress: "{done} of {total} projects",
  projects: [
    {
      id: "keychain",
      emoji: "🔑",
      title: "Name keychain",
      goal: "A plate with your name raised on it and a hole for the ring, ready to print.",
      learns: "shapes, sizes, holes, text, colours, align, group, export",
      minutes: 5,
      steps: [
        { id: "box", title: "Add a box", text: "In the ribbon, «Shapes» group, pick «Box» and click the workplane.", check: k.box },
        { id: "plate", title: "Make it a plate", text: "With the box selected, type Length 50, Width 20 and Height 3 mm in the panel on the right (or into the dimensions in the view; Q shows them).", keys: ["Q"], check: k.plate },
        { id: "hole", title: "Make the hole", text: "Add a 5 × 5 mm cylinder near one end and turn it into a hole with H.", keys: ["H"], check: k.holeCylinder },
        { id: "text", title: "Write your name", text: "Add the «Text» shape and type your name in its settings (panel on the right).", check: k.text },
        { id: "raise", title: "Put it on the plate", text: "Raise the text so it sits on the plate (elevation 3 mm), or press D and then C to set it onto the top face.", keys: ["D", "C"], check: k.textRaised },
        { id: "colour", title: "Give it another colour", text: "With the text selected, pick a colour other than the plate's in the right panel.", check: k.textColour },
        { id: "align", title: "Centre it", text: "Select plate and text (Shift + click) and press L to align them to the centre.", keys: ["Shift+Click", "L"] },
        { id: "group", title: "Group it all", text: "Select everything (Ctrl+A) and group (Ctrl+G): the hole goes through the plate.", keys: ["Ctrl+A", "Ctrl+G"], check: k.groupWithHole },
        { id: "multi", title: "Bring the colours back", text: "With the group selected press Shift+M: each part shows its own colour again.", keys: ["Shift+M"], check: k.multicolor },
        { id: "export", title: "Export it", text: "Press Ctrl+E and save the keychain as 3MF (keeps the colours) or STL.", keys: ["Ctrl+E"] },
      ],
    },
    {
      id: "jar",
      emoji: "🫙",
      title: "Jar with a screw lid",
      goal: "A hollow jar with its threaded lid, for screws, spices or anything you like.",
      learns: "shell, lids, threads, edges, tool search, placing, history",
      minutes: 5,
      steps: [
        { id: "cyl", title: "Add a cylinder", text: "Add a cylinder and make it 40 × 40 × 40 mm.", check: k.bigCylinder },
        { id: "shell", title: "Hollow it", text: "Press Ctrl+K, type «Shell» and hollow the cylinder with a 2 mm wall, leaving the top face open.", keys: ["Ctrl+K"], check: k.shelled },
        { id: "lid", title: "Make the screw lid", text: "Press Ctrl+K, type «Lid», pick the thread type and press «Make lid». The thread is cut into jar and lid together.", keys: ["Ctrl+K"], check: k.threadedLid },
        { id: "edge", title: "Soften an edge", text: "Select the lid, click its top edge and press B to round it (or Shift+B for a chamfer).", keys: ["B", "Shift+B"], check: k.edgeTreated },
        { id: "place", title: "Lay it out for printing", text: "Move the lid beside the jar and press D to set it on the workplane. Every part should lie flat on the bed.", keys: ["D"] },
        { id: "version", title: "Save a version", text: "Press the tree button beside the view cube, then «Save version»: you can come back to this point any time." },
      ],
    },
    {
      id: "stand",
      emoji: "📱",
      title: "Phone stand",
      goal: "A tilted stand with a cable slot, drawn from a sketch.",
      learns: "sketch, extrude, fillet, mirror, rotate, workplane, through holes",
      minutes: 7,
      steps: [
        { id: "sketch", title: "Go to Sketch", text: "Press the «Sketch» tab, beside «3D editor».", check: k.sketchMode },
        { id: "draw", title: "Draw the profile and extrude it", text: "With the line or polygon tool draw a tilted L profile (about 80 mm high) and press «Extrude sketch» with 70 mm thickness.", check: k.extruded },
        { id: "fillet", title: "Round the edges", text: "Select the stand, click its outer edges and press B.", keys: ["B"], check: k.filleted },
        { id: "mirror", title: "Try mirroring it", text: "Duplicate the stand (Ctrl+D) and mirror the copy with M. Then delete the one you do not want.", keys: ["Ctrl+D", "M"], check: k.mirrored },
        { id: "rotate", title: "Rotate it", text: "Press R and turn a part with the ring; with Shift it goes in fine steps.", keys: ["R", "Shift+R"], check: k.turned },
        { id: "workplane", title: "Use the workplane", text: "Press W and click the stand's bottom face: what you add now is built on that face. Alt+W puts it back.", keys: ["W", "Alt+W"] },
        { id: "cable", title: "Cable slot", text: "Add a cylinder or box as a hole (H) where the cable goes and group it with the stand (Ctrl+G).", keys: ["H", "Ctrl+G"], check: k.sketchWithHole },
      ],
    },
    {
      id: "organizer",
      emoji: "🗄️",
      title: "Drawer organiser",
      goal: "Gridfinity bins with compartments and labels, to tidy up any drawer.",
      learns: "parametric shapes, settings, duplicate, colours, align, lock, hide",
      minutes: 5,
      steps: [
        { id: "bin", title: "Add a Gridfinity bin", text: "Press Ctrl+K, type «Gridfinity» and place it on the workplane.", keys: ["Ctrl+K"], check: k.gridfinity },
        { id: "split", title: "Split it into compartments", text: "In the settings on the right, set 2 or more compartments.", check: k.compartments },
        { id: "label", title: "Add a label", text: "Turn on the label shelf on one side.", check: k.label },
        { id: "copy", title: "Make another one", text: "Duplicate the bin with Ctrl+D (or drag with Alt).", keys: ["Ctrl+D"], check: k.twoBins },
        { id: "colour", title: "Tell them apart", text: "Give each bin its own colour.", check: k.binColours },
        { id: "align", title: "Line them up", text: "Select both and press L to align them in a row.", keys: ["L"] },
        { id: "lock", title: "Lock one", text: "Select a bin and lock it with Ctrl+L so it cannot be moved by mistake.", keys: ["Ctrl+L"], check: k.locked },
        { id: "hide", title: "Hide and show", text: "Hide a bin with Ctrl+H and show it again with Ctrl+Shift+H.", keys: ["Ctrl+H", "Ctrl+Shift+H"] },
      ],
    },
    {
      id: "cansat",
      emoji: "🚀",
      title: "Your first CanSat",
      goal: "The structure of a CanSat for the ESERO/ESA challenge: can, lids and parachute cord holes, within the rules.",
      learns: "CanSat tab, volume, cans, lids, parts, rules, history",
      minutes: 6,
      steps: [
        { id: "tab", title: "Open the CanSat tab", text: "Press «CanSat», beside «Sketch». The 3D editor tools stay available.", check: k.cansatOpen },
        { id: "volume", title: "Add the allowed volume", text: "In «Can volume», press «Add can volume»: you see the space your CanSat may take.", check: k.cansatVolume },
        { id: "can", title: "Make the can", text: "In «Can and lids», pick a model (plain, perforated, soda can or cage) and make it.", check: k.cansatCan },
        { id: "lid", title: "Give it a lid", text: "Pick the top lid's closure (thread, bayonet, click, screws…) and make it.", check: k.cansatLid },
        { id: "ring", title: "Parachute", text: "Under the top lid, press «Parachute cord holes». The cords are knotted inside over a washer.", check: k.cansatRing },
        { id: "rules", title: "Check the rules", text: "Look at the panel's rule check: diameter, height and mass should be green." },
        { id: "history", title: "Go back without fear", text: "Open the history (under the view cube), click an earlier step and come back to now: nothing is lost." },
      ],
    },
    ...moreProjects("en"),
  ],
};

export function academyText(language: Language): CourseText {
  return language === "es" ? ES : EN;
}

export function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
}
