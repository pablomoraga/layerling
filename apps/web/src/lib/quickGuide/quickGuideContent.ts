/**
 * [mis-mejoras] Contenido de la guía rápida de la barra inferior: tutorial, atajos más usados, vista, CanSat e
 * historial. Español e inglés; el resto de idiomas usa el inglés. Va aparte de los mensajes de layerling, que exigen
 * los 27 idiomas.
 */
import type { Language } from "@/lib/i18n";

export type GuideIcon =
  | "shape" | "move" | "hole" | "group" | "export" | "undo" | "redo" | "copy" | "paste" | "duplicate" | "delete"
  | "ungroup" | "mirror" | "align" | "rotate" | "drop" | "search" | "save" | "import" | "hide" | "lock" | "escape"
  | "orbit" | "pan" | "zoom" | "views" | "focus" | "home" | "workplane" | "dimensions" | "rocket" | "ruler"
  | "parachute" | "cpu" | "check" | "history" | "branch" | "version" | "keyboard" | "help" | "solid" | "fillet";

export type GuideItem = {
  icon: GuideIcon;
  title: string;
  text: string;
  /** Teclas en nombres ingleses (como ShortcutsModal); se muestran con los nombres del idioma elegido. */
  keys?: string[];
};

export type GuideSection = { id: string; title: string; intro: string; tutorial?: boolean; items: GuideItem[] };

type GuideText = {
  button: string;
  buttonHint: string;
  title: string;
  subtitle: string;
  close: string;
  search: string;
  noResults: string;
  allShortcuts: string;
  allShortcutsHint: string;
  hoverHint: string;
  step: string;
  sections: GuideSection[];
};

const ES: GuideText = {
  button: "Guía rápida",
  buttonHint: "Manual, tutorial y recordatorio de las opciones y atajos más usados",
  title: "Guía rápida",
  subtitle: "Lo más usado de TrazoCube en una página. Pasa el ratón por encima de cada tarjeta para ver qué hace.",
  close: "Ocultar guía (Esc)",
  search: "Buscar en la guía…",
  noResults: "Nada coincide con la búsqueda.",
  allShortcuts: "Todos los atajos",
  allShortcutsHint: "Abre la lista completa de atajos de teclado de TrazoCube",
  hoverHint: "Pasa el ratón por una tarjeta para ver aquí la explicación completa.",
  step: "Paso {n}",
  sections: [
    {
      id: "start",
      title: "Primeros pasos",
      intro: "Un diseño completo en cinco pasos, de la forma básica al archivo para imprimir.",
      tutorial: true,
      items: [
        { icon: "shape", title: "Añade una forma", text: "Elige una forma básica (cubo, cilindro, esfera…) en la cinta de Editor 3D y haz clic en el plano de trabajo para colocarla." },
        { icon: "move", title: "Muévela y dale tamaño", text: "Arrastra el cuerpo para moverlo. Los tiradores de las esquinas cambian el tamaño y el de arriba la altura. Para una medida exacta, haz clic o doble clic en una cota del dibujo, escríbela y pulsa Intro." },
        { icon: "hole", title: "Convierte en hueco", text: "Con un cuerpo seleccionado pulsa H y se convierte en hueco: al agruparlo con otro cuerpo, lo vacía. S lo vuelve sólido.", keys: ["H", "S"] },
        { icon: "group", title: "Agrupa", text: "Selecciona varios cuerpos (Mayús + clic o arrastrando un recuadro) y agrupa: los huecos restan y los sólidos se unen.", keys: ["Ctrl+G"] },
        { icon: "export", title: "Exporta para imprimir", text: "Exporta el diseño como STL o 3MF y ábrelo en tu programa de laminado.", keys: ["Ctrl+E"] },
      ],
    },
    {
      id: "edit",
      title: "Atajos más usados",
      intro: "Los atajos que se usan a cada momento al modelar.",
      items: [
        { icon: "undo", title: "Deshacer", text: "Vuelve un paso atrás. El historial de la izquierda muestra todos los pasos.", keys: ["Ctrl+Z"] },
        { icon: "redo", title: "Rehacer", text: "Repite el paso que deshiciste.", keys: ["Ctrl+Shift+Z", "Ctrl+Y"] },
        { icon: "copy", title: "Copiar", text: "Copia los cuerpos seleccionados.", keys: ["Ctrl+C"] },
        { icon: "paste", title: "Pegar", text: "Pega lo copiado. Con Mayús lo pega donde está el ratón.", keys: ["Ctrl+V", "Ctrl+Shift+V"] },
        { icon: "duplicate", title: "Duplicar", text: "Crea una copia al lado en un solo paso. También: Alt mientras arrastras.", keys: ["Ctrl+D"] },
        { icon: "delete", title: "Borrar", text: "Elimina la selección.", keys: ["Delete"] },
        { icon: "ungroup", title: "Desagrupar", text: "Separa un grupo en sus cuerpos. E entra en el grupo para editarlo sin deshacerlo.", keys: ["Ctrl+Shift+G", "E"] },
        { icon: "mirror", title: "Reflejar", text: "Refleja la selección como en un espejo.", keys: ["M"] },
        { icon: "align", title: "Alinear", text: "Alinea varios cuerpos entre sí por sus bordes o centros.", keys: ["L"] },
        { icon: "rotate", title: "Girar", text: "Gira la selección; con Mayús en pasos más finos.", keys: ["R", "Shift+R"] },
        { icon: "drop", title: "Bajar al plano", text: "Apoya la selección sobre el plano de trabajo.", keys: ["D"] },
        { icon: "fillet", title: "Redondear / chaflán", text: "Redondea las aristas elegidas o córtalas en chaflán.", keys: ["B", "Shift+B"] },
        { icon: "hide", title: "Ocultar", text: "Oculta la selección; con Mayús vuelven a verse los ocultos.", keys: ["Ctrl+H", "Ctrl+Shift+H"] },
        { icon: "lock", title: "Bloquear", text: "Bloquea la selección para no moverla por error.", keys: ["Ctrl+L"] },
        { icon: "escape", title: "Salir / deseleccionar", text: "Quita la selección o sale de la herramienta activa.", keys: ["Esc"] },
      ],
    },
    {
      id: "view",
      title: "Vista y navegación",
      intro: "Cómo moverte por el espacio de trabajo.",
      items: [
        { icon: "orbit", title: "Girar la vista", text: "Arrastra con el botón derecho del ratón. Sin nada seleccionado, las flechas también giran la vista.", keys: ["RightClick"] },
        { icon: "pan", title: "Desplazar la vista", text: "Arrastra con el botón central, o Ctrl + botón izquierdo.", keys: ["MiddleClick"] },
        { icon: "zoom", title: "Zoom", text: "Gira la rueda del ratón o usa + y −.", keys: ["Wheel", "+", "−"] },
        { icon: "views", title: "Vistas fijas", text: "Frente, atrás, izquierda, derecha, arriba y abajo. También con el cubo de vista de arriba a la izquierda.", keys: ["1 – 6"] },
        { icon: "focus", title: "Encuadrar la selección", text: "Acerca la vista a lo seleccionado.", keys: ["F"] },
        { icon: "home", title: "Vista inicial", text: "Vuelve a la vista de partida con todo el diseño.", keys: ["Home"] },
        { icon: "dimensions", title: "Cotas sobre el dibujo", text: "Haz clic en una, escribe la medida y pulsa Intro; Tab pasa a la siguiente. Con Q se muestran u ocultan.", keys: ["Q"] },
        { icon: "workplane", title: "Plano de trabajo", text: "Coloca el plano de trabajo sobre una cara para construir encima. Alt+W lo devuelve a su sitio.", keys: ["W", "Alt+W"] },
      ],
    },
    {
      id: "assembly",
      title: "Montar y separar piezas",
      intro: "Todo está en el menú del botón derecho sobre las piezas elegidas.",
      items: [
        { icon: "group", title: "Encajar", text: "Elige dos piezas, botón derecho y «Encajar». La tapa va a su cuerpo; en otras piezas, la pequeña baja sobre la grande hasta tocar. Quedan unidas sin fundirse." },
        { icon: "lock", title: "Montar conjunto", text: "Une varias piezas ya colocadas para moverlas como una sola. Cada una conserva su color y sus medidas." },
        { icon: "ungroup", title: "Separar en orden", text: "Deja las piezas del conjunto sueltas y ordenadas sobre la cama, listas para imprimir. Con una elegida, «Montar conjunto» las devuelve a su sitio." },
        { icon: "orbit", title: "Ver en 360°", text: "La vista da una vuelta completa alrededor de lo elegido. Esc o mover la vista la para." },
        { icon: "align", title: "Si no encajan solas", text: "Elige una pieza y usa «Alinear caras» (búscala con Ctrl+K): marcas la cara que se mueve y la cara a la que va.", keys: ["Ctrl+K"] },
        { icon: "check", title: "Pieza de prueba de la tapa", text: "Recorta solo el borde y el cierre para probarlos antes de imprimir todo. Con Ctrl+K escribe «probar tapa».", keys: ["Ctrl+K"] },
        { icon: "ruler", title: "Aviso de holgura", text: "Elige tu material en el panel de la tapa: si la holgura es pequeña para él, te avisa y te propone otra." },
      ],
    },
    {
      id: "templates",
      title: "Plantillas y Bricks",
      intro: "Diseños que se hacen a partir de tus medidas. Un diseño nuevo toma su nombre, como «Organizador de cajón 300 × 200».",
      items: [
        { icon: "shape", title: "Organizador de cajón", text: "Escribe el ancho, el fondo y el alto del cajón por dentro y cuántas cajas quieres. La holgura ya se descuenta." },
        { icon: "cpu", title: "Caja para una placa", text: "Elige tu placa y sale la caja con apoyos, huecos para los conectores y tapa." },
        { icon: "rocket", title: "Minidrón con ESP32", text: "Elige motor, hélice y placa. Calcula el peso y si los motores levantan lo suficiente. Los pesos y empujes de partida son orientativos: pon los tuyos." },
        { icon: "move", title: "Coche de CO₂", text: "Base para la competición escolar STEM Racing, con sus medidas comprobadas. Compáralas con el reglamento de tu sede." },
        { icon: "solid", title: "Escuadra con tornillos", text: "Soporte en ángulo recto con refuerzo y agujeros." },
        { icon: "shape", title: "Bricks", text: "Piezas de construcción por unidades: ladrillos de tetones, barras de 12,5 mm y tiras de media pulgada. Imprime antes una pequeña para probar el ajuste." },
      ],
    },
    {
      id: "cansat",
      title: "CanSat",
      intro: "La pestaña CanSat, junto a Editor 3D y Boceto, para el desafío CanSat de ESERO/ESA.",
      items: [
        { icon: "rocket", title: "Abrir la pestaña CanSat", text: "Abre el panel CanSat sin ocultar las herramientas del Editor 3D." },
        { icon: "solid", title: "Lata y tapas", text: "Elige el modelo de lata (sólida, perforada, tipo refresco o jaula), el vaciado y el perforado, y las tapas: a presión, rosca con número de vueltas, bayoneta, clic, ganchos a presión o tornillos." },
        { icon: "ruler", title: "Comprobar las reglas", text: "Revisa en directo el diámetro, la altura y la masa frente a los límites del concurso." },
        { icon: "cpu", title: "Piezas CanSat", text: "Añade guías, bandeja, porta-baterías, un anillo para probar el cierre y los pasos de cuerda del paracaídas." },
        { icon: "views", title: "Un color por parte", text: "Lata, tapas, bandeja, pilas y piezas propias salen de colores distintos para reconocerlas. Puedes cambiarlos y se respetan." },
        { icon: "parachute", title: "Calculadora de paracaídas", text: "Calcula el diámetro del paracaídas para la velocidad de descenso que pide el reglamento." },
        { icon: "check", title: "Antes de imprimir", text: "Revisa que el panel de reglas esté en verde y exporta la lata y las tapas por separado." },
      ],
    },
    {
      id: "history",
      title: "Historial y versiones",
      intro: "Ir hacia atrás sin perder nada, como en los programas profesionales.",
      items: [
        { icon: "history", title: "Línea de tiempo", text: "El panel bajo el cubo de vista muestra cada paso. Haz clic en uno para ver el diseño como estaba y volver a ese estado." },
        { icon: "version", title: "Guardar versión", text: "En «Versiones y ramas», pon nombre al punto en que estás para volver a él cuando quieras." },
        { icon: "version", title: "¿Qué cambió?", text: "En una versión guardada, compara con el diseño de ahora o con otra versión: piezas añadidas, quitadas y medidas cambiadas." },
        { icon: "branch", title: "Ramas automáticas", text: "Si deshaces pasos y haces otra cosa, los pasos deshechos se guardan como una rama: se pueden restaurar." },
        { icon: "undo", title: "Navegar el historial", text: "En la vista del historial, las flechas y la rueda recorren los pasos; Esc la cierra.", keys: ["← / → / ↑ / ↓", "Esc"] },
      ],
    },
    {
      id: "help",
      title: "Buscar y ayuda",
      intro: "Cuando no encuentras algo.",
      items: [
        { icon: "search", title: "Buscar cualquier herramienta", text: "Escribe lo que quieres hacer («hacer rosca», «cortar a la mitad») y TrazoCube te muestra la herramienta.", keys: ["Ctrl+K"] },
        { icon: "search", title: "Ver cómo va montado", text: "Con Ctrl+K escribe «Vista explosionada» (también al final del menú del ojo): un deslizador separa las piezas y puedes guardar la imagen.", keys: ["Ctrl+K"] },
        { icon: "focus", title: "Tutoriales que señalan el botón", text: "En Aprender, un aro naranja rodea el botón de cada paso. Si está dentro de un menú, primero señala el menú." },
        { icon: "views", title: "Pantalla pequeña", text: "En una ventana estrecha, las propiedades y el historial empiezan plegados para que veas la pieza. Pulsa «Ver propiedades» para abrirlas." },
        { icon: "help", title: "Guía de herramientas", text: "Es la guía original de layerling, en el libro de la barra de arriba: explica las herramientas por temas." },
        { icon: "help", title: "Ayuda interactiva", text: "Señala cualquier botón y te explica para qué sirve.", keys: ["Shift+F1"] },
        { icon: "save", title: "Guardar", text: "Guarda el diseño ahora (también se guarda solo).", keys: ["Ctrl+S"] },
        { icon: "import", title: "Importar", text: "Trae un STL, 3MF, SVG o imagen al diseño.", keys: ["Ctrl+I"] },
        { icon: "keyboard", title: "Modo concentración", text: "Oculta todo lo que no es el espacio de trabajo.", keys: ["Ctrl+Shift+F"] },
      ],
    },
  ],
};

const EN: GuideText = {
  button: "Quick guide",
  buttonHint: "Manual, tutorial and reminder of the most used options and shortcuts",
  title: "Quick guide",
  subtitle: "The most used parts of TrazoCube on one page. Hover over a card to see what it does.",
  close: "Hide guide (Esc)",
  search: "Search the guide…",
  noResults: "Nothing matches the search.",
  allShortcuts: "All shortcuts",
  allShortcutsHint: "Opens TrazoCube's full list of keyboard shortcuts",
  hoverHint: "Hover over a card to read its full explanation here.",
  step: "Step {n}",
  sections: [
    {
      id: "start",
      title: "First steps",
      intro: "A complete design in five steps, from a basic shape to a file to print.",
      tutorial: true,
      items: [
        { icon: "shape", title: "Add a shape", text: "Pick a basic shape (box, cylinder, sphere…) in the 3D editor ribbon and click the workplane to place it." },
        { icon: "move", title: "Move and size it", text: "Drag the body to move it. The corner handles change the size and the top one the height. For an exact size, click or double-click a dimension on the drawing, type it and press Enter." },
        { icon: "hole", title: "Make it a hole", text: "With a body selected press H and it becomes a hole: grouped with another body, it cuts it. S makes it solid again.", keys: ["H", "S"] },
        { icon: "group", title: "Group", text: "Select several bodies (Shift + click or drag a box) and group them: holes subtract and solids join.", keys: ["Ctrl+G"] },
        { icon: "export", title: "Export to print", text: "Export the design as STL or 3MF and open it in your slicer.", keys: ["Ctrl+E"] },
      ],
    },
    {
      id: "edit",
      title: "Most used shortcuts",
      intro: "The shortcuts you use all the time while modelling.",
      items: [
        { icon: "undo", title: "Undo", text: "Goes one step back. The history panel on the left shows every step.", keys: ["Ctrl+Z"] },
        { icon: "redo", title: "Redo", text: "Repeats the step you undid.", keys: ["Ctrl+Shift+Z", "Ctrl+Y"] },
        { icon: "copy", title: "Copy", text: "Copies the selected bodies.", keys: ["Ctrl+C"] },
        { icon: "paste", title: "Paste", text: "Pastes what you copied. With Shift it pastes at the mouse.", keys: ["Ctrl+V", "Ctrl+Shift+V"] },
        { icon: "duplicate", title: "Duplicate", text: "Makes a copy beside it in one step. Also: Alt while dragging.", keys: ["Ctrl+D"] },
        { icon: "delete", title: "Delete", text: "Removes the selection.", keys: ["Delete"] },
        { icon: "ungroup", title: "Ungroup", text: "Splits a group into its bodies. E enters the group to edit it without ungrouping.", keys: ["Ctrl+Shift+G", "E"] },
        { icon: "mirror", title: "Mirror", text: "Mirrors the selection.", keys: ["M"] },
        { icon: "align", title: "Align", text: "Aligns several bodies by their edges or centres.", keys: ["L"] },
        { icon: "rotate", title: "Rotate", text: "Rotates the selection; with Shift in finer steps.", keys: ["R", "Shift+R"] },
        { icon: "drop", title: "Drop to workplane", text: "Sets the selection down on the workplane.", keys: ["D"] },
        { icon: "fillet", title: "Fillet / chamfer", text: "Rounds the chosen edges or cuts them at an angle.", keys: ["B", "Shift+B"] },
        { icon: "hide", title: "Hide", text: "Hides the selection; with Shift hidden bodies show again.", keys: ["Ctrl+H", "Ctrl+Shift+H"] },
        { icon: "lock", title: "Lock", text: "Locks the selection so it cannot be moved by mistake.", keys: ["Ctrl+L"] },
        { icon: "escape", title: "Leave / deselect", text: "Clears the selection or leaves the active tool.", keys: ["Esc"] },
      ],
    },
    {
      id: "view",
      title: "View and navigation",
      intro: "How to move around the workspace.",
      items: [
        { icon: "orbit", title: "Orbit", text: "Drag with the right mouse button. With nothing selected, the arrow keys orbit too.", keys: ["RightClick"] },
        { icon: "pan", title: "Pan", text: "Drag with the middle button, or Ctrl + left button.", keys: ["MiddleClick"] },
        { icon: "zoom", title: "Zoom", text: "Turn the mouse wheel or use + and −.", keys: ["Wheel", "+", "−"] },
        { icon: "views", title: "Fixed views", text: "Front, back, left, right, top and bottom. Also with the view cube at the top left.", keys: ["1 – 6"] },
        { icon: "focus", title: "Frame selection", text: "Zooms the view to the selection.", keys: ["F"] },
        { icon: "home", title: "Home view", text: "Returns to the starting view with the whole design.", keys: ["Home"] },
        { icon: "dimensions", title: "Dimensions on the drawing", text: "Click one, type the size and press Enter; Tab goes to the next. Q shows or hides them.", keys: ["Q"] },
        { icon: "workplane", title: "Workplane", text: "Puts the workplane on a face to build on top of it. Alt+W puts it back.", keys: ["W", "Alt+W"] },
      ],
    },
    {
      id: "assembly",
      title: "Assemble and take apart",
      intro: "Everything is in the right-click menu on the selected parts.",
      items: [
        { icon: "group", title: "Fit together", text: "Select two parts, right-click and choose «Fit together». A lid goes to its body; with other parts, the small one comes down on the large one until they touch. They are joined without merging." },
        { icon: "lock", title: "Assemble", text: "Joins several placed parts so they move as one. Each keeps its colour and sizes." },
        { icon: "ungroup", title: "Lay out in order", text: "Puts the assembly's parts loose and in order on the bed, ready to print. With one selected, «Assemble» puts them back in place." },
        { icon: "orbit", title: "Look around, 360°", text: "The view goes once around the selection. Esc or moving the view stops it." },
        { icon: "align", title: "If they do not fit by themselves", text: "Select one part and use «Align faces» (find it with Ctrl+K): pick the face that moves and the face it goes to.", keys: ["Ctrl+K"] },
        { icon: "check", title: "Lid test piece", text: "Cuts out just the rim and the closure, to try them before printing everything. Press Ctrl+K and type «lid test».", keys: ["Ctrl+K"] },
        { icon: "ruler", title: "Clearance warning", text: "Choose your material in the lid panel: if the gap is small for it, you are told and given another." },
      ],
    },
    {
      id: "templates",
      title: "Templates and Bricks",
      intro: "Designs made from your own sizes. A new design takes its name, such as “Drawer organiser 300 × 200”.",
      items: [
        { icon: "shape", title: "Drawer organiser", text: "Type the drawer's width, depth and height inside and how many boxes you want. The clearance is already taken off." },
        { icon: "cpu", title: "Box for a board", text: "Choose your board and get its box with supports, connector openings and a lid." },
        { icon: "rocket", title: "ESP32 mini drone", text: "Choose motor, propeller and board. It works out the weight and whether the motors lift enough. The starting weights and thrusts are only a guide: enter yours." },
        { icon: "move", title: "CO₂ car", text: "A base for the STEM Racing school competition, with its sizes checked. Compare them with your own rules." },
        { icon: "solid", title: "Bracket with screws", text: "A right-angle support with a rib and holes." },
        { icon: "shape", title: "Bricks", text: "Construction parts by units: studded bricks, 12.5 mm beams and half-inch strips. Print a small one first to try the fit." },
      ],
    },
    {
      id: "cansat",
      title: "CanSat",
      intro: "The CanSat tab, beside 3D editor and Sketch, for the ESERO/ESA CanSat challenge.",
      items: [
        { icon: "rocket", title: "Open the CanSat tab", text: "Opens the CanSat panel without hiding the 3D editor tools." },
        { icon: "solid", title: "Can and lids", text: "Choose the can model (solid, perforated, soda can or cage), the hollowing and perforation, and the lids: press fit, thread with number of turns, bayonet, click, snap hooks or screws." },
        { icon: "ruler", title: "Check the rules", text: "Checks diameter, height and mass live against the competition limits." },
        { icon: "cpu", title: "CanSat parts", text: "Adds guides, a tray, a battery holder, a ring to test the closure and the parachute cord holes." },
        { icon: "views", title: "One colour per part", text: "Can, lids, tray, batteries and your own parts come in different colours so you can tell them apart. Change them and your choice stays." },
        { icon: "parachute", title: "Parachute calculator", text: "Works out the parachute diameter for the descent speed the rules ask for." },
        { icon: "check", title: "Before printing", text: "Make sure the rules panel is green and export the can and the lids separately." },
      ],
    },
    {
      id: "history",
      title: "History and versions",
      intro: "Go back without losing anything, as in professional programs.",
      items: [
        { icon: "history", title: "Timeline", text: "The panel under the view cube shows every step. Click one to see the design as it was and go back to it." },
        { icon: "version", title: "Save version", text: "In «Versions & branches», name the point you are at to come back to it any time." },
        { icon: "version", title: "What changed?", text: "On a saved version, compare it with the design now or with another version: parts added, removed and sizes changed." },
        { icon: "branch", title: "Automatic branches", text: "If you undo steps and then do something else, the undone steps are kept as a branch you can restore." },
        { icon: "undo", title: "Browse the history", text: "In the history view, the arrow keys and the wheel step through it; Esc closes it.", keys: ["← / → / ↑ / ↓", "Esc"] },
      ],
    },
    {
      id: "help",
      title: "Search and help",
      intro: "When you cannot find something.",
      items: [
        { icon: "search", title: "Find any tool", text: "Type what you want to do («make a thread», «cut in half») and TrazoCube shows you the tool.", keys: ["Ctrl+K"] },
        { icon: "search", title: "See how it fits together", text: "Press Ctrl+K and type “Exploded view” (also last in the eye menu): a slider moves the parts apart, and you can save the picture.", keys: ["Ctrl+K"] },
        { icon: "focus", title: "Tutorials that point at the button", text: "In Learn, an orange ring surrounds the button of each step. If it is inside a menu, it points at the menu first." },
        { icon: "views", title: "Small screen", text: "In a narrow window, properties and history start folded so you can see the part. Press “Show properties” to open them." },
        { icon: "help", title: "Tool guide", text: "layerling's original guide, under the book in the top bar: it explains the tools by topic." },
        { icon: "help", title: "Interactive help", text: "Point at any button and it explains what it is for.", keys: ["Shift+F1"] },
        { icon: "save", title: "Save", text: "Saves the design now (it also saves by itself).", keys: ["Ctrl+S"] },
        { icon: "import", title: "Import", text: "Brings an STL, 3MF, SVG or image into the design.", keys: ["Ctrl+I"] },
        { icon: "keyboard", title: "Focus mode", text: "Hides everything that is not the workspace.", keys: ["Ctrl+Shift+F"] },
      ],
    },
  ],
};

export function quickGuideText(language: Language): GuideText {
  return language === "es" ? ES : EN;
}
