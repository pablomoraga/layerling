/** [mis-mejoras] Contenido del espacio del profesor. En español: es material propio, no parte de la interfaz. */
import { CANSAT_RULES as R } from "@/lib/cansat/cansatRules";

export type Fact = { title: string; text: string; keys?: string[] };

export const SCREEN_ZONES: Fact[] = [
  { title: "Pestañas", text: "Editor 3D para construir, Boceto para dibujar en plano, CanSat para el desafío, Plantillas para empezar con algo hecho y Bricks para piezas de construcción." },
  { title: "Cinta de herramientas", text: "Formas, combinar, aristas, superficie, imprimir. Si no encuentras algo, Ctrl+K lo busca por su nombre." },
  { title: "Cubo de vista e historial", text: "Gira la vista. Debajo está cada paso hecho; al lado, el árbol de versiones." },
  { title: "Plano de trabajo", text: "La cama de la impresora. Todo se mide desde aquí, en milímetros." },
  { title: "Ajustes de la pieza", text: "Medidas exactas, color y opciones de lo que esté seleccionado." },
  { title: "Guía rápida", text: "Recordatorio de opciones y atajos, siempre a mano." },
];

export const QUICK_STEPS: Fact[] = [
  { title: "Coloca", text: "Elige una forma y haz clic en el plano." },
  { title: "Mide", text: "Haz clic en una cota del dibujo, escribe la medida y pulsa Intro. También en el panel de la derecha." },
  { title: "Convierte en hueco", text: "Lo que quieras quitar, márcalo como hueco.", keys: ["H"] },
  { title: "Agrupa", text: "Los huecos restan y los sólidos se unen.", keys: ["Ctrl+G"] },
  { title: "Exporta", text: "3MF o STL para el programa de laminado.", keys: ["Ctrl+E"] },
];

export const GLOSSARY: Fact[] = [
  { title: "Sólido", text: "Cuerpo que ocupa material." },
  { title: "Hueco", text: "Cuerpo que quita material al agruparlo con otro." },
  { title: "Agrupar", text: "Unir varios cuerpos en uno. Se puede deshacer con Desagrupar." },
  { title: "Conjunto", text: "Varias piezas montadas que se mueven juntas sin fundirse." },
  { title: "Boceto", text: "Dibujo plano con medidas del que sale un cuerpo." },
  { title: "Extruir", text: "Dar altura a un boceto." },
  { title: "Vaciar", text: "Dejar solo las paredes, con el grosor que elijas." },
  { title: "Chaflán", text: "Arista cortada en ángulo. Se imprime bien por abajo." },
  { title: "Redondeo", text: "Arista curva. Más cómoda al tacto y más resistente en esquinas interiores." },
  { title: "Holgura", text: "Espacio libre entre dos piezas para que encajen. Se mide por lado." },
  { title: "Voladizo", text: "Parte sin nada debajo. Más de 45° desde la vertical suele pedir soportes." },
  { title: "Puente", text: "Tramo horizontal apoyado en sus dos extremos. Si es corto, sale sin soportes." },
  { title: "Paso de rosca", text: "Lo que avanza la tapa en una vuelta completa." },
  { title: "Bayoneta", text: "Cierre que entra recto y se bloquea con un giro corto." },
  { title: "Inserto", text: "Rosca de latón que se mete en caliente para atornillar muchas veces." },
  { title: "Malla", text: "Cuerpo hecho de triángulos, como un STL." },
  { title: "Laminar", text: "Convertir el modelo en capas para la impresora." },
];

/** Montar y separar piezas, con el botón derecho. */
export const ASSEMBLY: Fact[] = [
  { title: "Encajar", text: "Elige dos piezas (Mayús + clic), botón derecho y «Encajar». La tapa va a su cuerpo; si no, la pequeña baja sobre la grande hasta tocar." },
  { title: "Ver en 360°", text: "La vista rodea lo elegido. Va bien para explicar el montaje en la pizarra digital." },
  { title: "Separar en orden", text: "Las piezas quedan sueltas y ordenadas sobre la cama para imprimirlas." },
  { title: "Montar conjunto", text: "Con una de esas piezas elegida, todas vuelven a su sitio." },
];

/** Lo que hacen las plantillas y en qué fijarse en clase. */
export const TEMPLATES: Fact[] = [
  { title: "Organizador de cajón", text: "Pide ancho, fondo y alto por dentro. Para trabajar la medida, el reparto y la holgura." },
  { title: "Nombres automáticos", text: "Un diseño nuevo toma el nombre de la plantilla y sus medidas: ayuda a reconocer cada entrega. Pide que añadan el del equipo." },
  { title: "Caja para una placa", text: "Caja con apoyos, huecos y tapa para placas como las de Keyestudio. Une diseño y electrónica." },
  { title: "Minidrón con ESP32", text: "Compara peso y empuje. Los valores de partida son orientativos: pesad vuestras piezas. Se programa sin hélices y se vuela en interior, con una persona adulta y nadie cerca." },
  { title: "Coche de CO₂", text: "Base para STEM Racing (antes F1 in Schools), con medidas del reglamento australiano de 2025. Comprobad el de vuestra sede antes de imprimir." },
  { title: "Bricks", text: "Ladrillos de tetones, barras de 12,5 mm y tiras de media pulgada. Para trabajar patrones, múltiplos y tolerancias. Son piezas compatibles, no oficiales." },
];

/** Para ver el proceso del alumnado y no solo el resultado. */
export const PROCESS: Fact[] = [
  { title: "Tutoriales con el botón señalado", text: "En Aprender, un aro naranja rodea el botón que toca. Cada alumno avanza a su ritmo y pregunta menos dónde está cada cosa." },
  { title: "Portátiles pequeños", text: "Con la ventana estrecha, las propiedades empiezan plegadas para ver la pieza. Se abren con el botón «Ver propiedades»." },
  { title: "¿Qué cambió?", text: "Pide que guarden una versión en cada sesión. Al compararlas se ve qué piezas y medidas cambiaron." },
  { title: "Pieza de prueba de la tapa", text: "Ctrl+K y «probar tapa»: imprime solo el borde y el cierre. Ahorra plástico y tiempo de impresora." },
  { title: "Aviso de holgura", text: "En el panel de la tapa, cada equipo elige su material y ve si la holgura es pequeña para él." },
];

export type Closure = { id: "thread" | "bayonet" | "click" | "hooks" | "screws"; title: string; use: string; care: string };
export const CLOSURES: Closure[] = [
  { id: "thread", title: "Rosca", use: "Firme y sencilla. Buena primera opción.", care: "Gira varias vueltas: los cables no deben ir sujetos a la tapa." },
  { id: "bayonet", title: "Bayoneta", use: "Abre y cierra con un giro corto.", care: "Va por fuera: la lata no puede pasar de 59 mm de diámetro." },
  { id: "click", title: "Clic", use: "Lo más rápido en el campo.", care: "No confíes solo en él si la tapa sujeta el paracaídas." },
  { id: "hooks", title: "Ganchos a presión", use: "Cuatro patas con diente que entran en las ventanas de la lata.", care: "Necesita pared recta. Imprime antes el anillo de prueba: las patas se parten si el plástico es frágil." },
  { id: "screws", title: "Tornillos", use: "Lo más seguro para la tapa del paracaídas.", care: "Pesa más y los postes quitan sitio dentro." },
];

export const FITS: { gap: string; feel: string; use: string }[] = [
  { gap: "0,1 mm", feel: "Muy justo", use: "Encajar a presión y no volver a abrir" },
  { gap: "0,2 mm", feel: "Ajustado", use: "Tapas en una impresora bien calibrada" },
  { gap: "0,3 mm", feel: "Cómodo", use: "Punto de partida si no conoces la impresora" },
  { gap: "0,4 mm", feel: "Suelto", use: "Piezas que se mueven o impresora poco fina" },
];

export const CANSAT_FACTS: { label: string; value: string }[] = [
  { label: "Colores", value: "Cada parte sale de un color distinto" },
  { label: "Diámetro máximo", value: `${R.diameterMm} mm` },
  { label: "Altura máxima", value: `${R.heightMm} mm` },
  { label: "Sobresale arriba o abajo", value: `${R.maxProtrusionMm} mm como máximo` },
  { label: "Masa total", value: `${R.minMassG} a ${R.maxMassG} g` },
  { label: "Anclaje del paracaídas", value: `${R.recoveryAttachmentN} N` },
  { label: "Descenso recomendado", value: `${R.minDescentMs} a ${R.maxDescentMs} m/s` },
  { label: "Aceleración que soporta", value: `${R.launchAccelerationG} g` },
  { label: "Batería", value: `${R.minBatteryHours} h, sin LiPo` },
];

export type Lesson = { title: string; goal: string; academy?: string; plan: [string, string][]; result: string };
export const LESSONS: Lesson[] = [
  {
    title: "Primeras formas", goal: "Colocar, medir y restar volúmenes.", academy: "Llavero con tu nombre",
    plan: [["10 min", "Muestra el mapa de la pantalla y cómo girar la vista."], ["10 min", "Haz con el grupo una placa con un agujero: sólido menos hueco."], ["25 min", "Academia: cada alumno hace su llavero."], ["10 min", "Exportan y comparan dos llaveros. ¿Cuál se rompería antes?"]],
    result: "Llavero en 3MF.",
  },
  {
    title: "Paredes y encajes", goal: "Entender grosor de pared y holgura.", academy: "Bote con tapa de rosca",
    plan: [["10 min", "Reparte dos piezas impresas: una que entra y otra que no. ¿Por qué?"], ["30 min", "Academia: bote con tapa de rosca."], ["15 min", "Cada equipo elige una holgura distinta y anota su predicción."]],
    result: "Bote con tapa y una predicción escrita.",
  },
  {
    title: "Dibujar para construir", goal: "Pasar de un boceto a un cuerpo.", academy: "Soporte para el móvil",
    plan: [["10 min", "Miden su móvil y dibujan el perfil en papel."], ["35 min", "Academia: soporte para el móvil."], ["10 min", "Deciden cómo colocarlo en la cama y lo justifican."]],
    result: "Soporte con medidas propias.",
  },
  {
    title: "Un organizador para mi cajón", goal: "Medir bien y repartir un espacio.", academy: "Organizador de cajón",
    plan: [["10 min", "Miden un cajón por dentro: ancho, fondo y alto. Dos personas lo miden por separado y comparan."], ["10 min", "Calculan en papel cuánto mide cada caja si ponen 3 × 2."], ["25 min", "Academia: escriben sus medidas, comparan con su cálculo y colorean las cajas."], ["10 min", "Explican por qué la caja mide algo menos que el hueco."]],
    result: "Cajas a medida y su cálculo.",
  },
  {
    title: "La lata CanSat", goal: "Diseñar dentro de unas reglas.", academy: "Tu primer CanSat",
    plan: [["10 min", "Presenta las reglas con la infografía del CanSat."], ["25 min", "Academia: tu primer CanSat."], ["10 min", "Cada equipo elige su cierre y lo defiende con un motivo."], ["10 min", "Preparan el anillo de prueba para imprimir."]],
    result: "Lata, tapa y anillo de prueba.",
  },
  {
    title: "Probar y mejorar", goal: "Decidir con datos y no a ojo.",
    plan: [["15 min", "Prueban el anillo impreso: ¿aprieta, baila o encaja?"], ["20 min", "Corrigen la holgura y guardan una versión con nombre."], ["10 min", "Cuelgan 5,1 kg del anclaje, cerca del suelo y sin nadie debajo."], ["10 min", "Anotan qué cambiaron y por qué."]],
    result: "Segunda versión, con su explicación.",
  },
];

/** Proyectos de varias sesiones, para adaptar al grupo. */
export const LONG_PROJECTS: Lesson[] = [
  {
    title: "Minidrón: peso y empuje", goal: "Usar una relación para decidir un diseño.",
    plan: [["Sesión 1", "Buscan el empuje de su motor y pesan placa, motores y batería."], ["Sesión 2", "Crean el bastidor en Plantillas y buscan que el empuje sea al menos el doble del peso."], ["Sesión 3", "Imprimen, pesan el bastidor y comparan con lo calculado."], ["Sesión 4", "Montaje y programación sin hélices. El vuelo, en interior y con supervisión."]],
    result: "Bastidor impreso y tabla de pesos.",
  },
  {
    title: "Coche de CO₂", goal: "Diseñar con un reglamento en la mano.",
    plan: [["Sesión 1", "Leen el reglamento de su sede y anotan las medidas obligatorias."], ["Sesión 2", "Crean la base en Plantillas y corrigen lo que no coincida."], ["Sesión 3", "Rediseñan la forma y guardan una versión por cada idea."], ["Sesión 4", "Comparan versiones y defienden la elegida."]],
    result: "Un diseño propio y su justificación.",
  },
];

export const RUBRIC: { what: string; start: string; good: string; great: string }[] = [
  { what: "Medidas", start: "Aproximadas", good: "Exactas y dentro de las reglas", great: "Exactas y justificadas" },
  { what: "Encajes", start: "No encajan", good: "Encajan tras un ajuste", great: "Predice la holgura y la comprueba" },
  { what: "Impresión", start: "Necesita muchos soportes", good: "Bien orientada", great: "Diseñada para no usar soportes" },
  { what: "Proceso", start: "Un solo intento", good: "Guarda versiones", great: "Explica qué cambió y por qué" },
];

export const PROBLEMS: Fact[] = [
  { title: "El agujero no se hace", text: "Falta agrupar: selecciona el cuerpo y el hueco y pulsa Ctrl+G." },
  { title: "Queda una capa finísima", text: "El hueco acaba justo en la superficie. Alárgalo 1 mm por cada lado." },
  { title: "La pieza flota", text: "Selecciónala y pulsa D para apoyarla en el plano." },
  { title: "La tapa no entra", text: "Mide la holgura de la impresora con su pieza de prueba e imprime primero el anillo del cierre." },
  { title: "«Encajar» dice que una pieza está bloqueada", text: "En el CanSat se suele elegir la guía transparente en vez de la lata. Ocúltala con Ctrl+H y elige lata y tapa (Mayús + clic)." },
  { title: "La pieza queda encima y no entra", text: "Es más grande que el hueco. Resta la holgura o usa «Alinear caras» para elegir dónde va." },
  { title: "No encuentro una herramienta", text: "Ctrl+K y escribe lo que quieres hacer." },
  { title: "He estropeado el diseño", text: "Ctrl+Z, o haz clic en un paso anterior del historial." },
  { title: "Cambié de ordenador y no está", text: "Los diseños se guardan en el navegador de cada equipo. Guarda el archivo .lyl y ábrelo en el otro." },
  { title: "La pantalla se ha quedado sin botones", text: "Está en modo concentración: Ctrl+Mayús+F." },
];

export const LINKS: { title: string; text: string; url: string }[] = [
  { title: "Mi web", text: "La dirección para el alumnado. No hay que instalar nada.", url: "https://trazocube.netlify.app" },
  { title: "Mi código", text: "Para quien quiera copiarlo o usarlo en su ordenador.", url: "https://github.com/pablomoraga/layerling" },
  { title: "Desafío CanSat", text: "Bases y fechas oficiales en ESERO España.", url: "https://esero.es/desafios/cansat/" },
  { title: "layerling original", text: "El proyecto en el que se basa esta versión (licencia AGPL-3.0).", url: "https://github.com/henmedia/layerling" },
];
