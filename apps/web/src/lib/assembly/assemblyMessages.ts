/** [mis-mejoras] Textos de Encajar, Montar conjunto y Separar en orden, en español e inglés. */
const ES = {
  fit: "Encajar", fitHint: "Lleva la pieza pequeña a su sitio en la grande y las une sin fundirlas",
  mount: "Montar conjunto", mountHint: "Une las piezas montadas, sin fundirlas, para moverlas juntas",
  separate: "Separar en orden", separateHint: "Deja las piezas sueltas y ordenadas sobre la cama para imprimir",
  look: "Ver en 360°", lookHint: "Da una vuelta completa alrededor de la pieza. Esc o mover la vista la para",
  working: "Encajando…", name: "Conjunto",
  fitted: "Encajadas. Con el botón derecho, «Separar en orden» las prepara para imprimir.",
  resting: "No entra una en otra: la he dejado apoyada encima. Si debía entrar, revisa la holgura o usa «Alinear caras».",
  locked: "«{name}» está bloqueada o es una guía, y no se puede encajar. Ocúltala (Ctrl+H) o desbloquéala, y elige las dos piezas.",
  failed: "No se han podido encajar. Prueba a colocarlas a mano con «Alinear caras».",
  mounted: "Conjunto montado.", separated: "Piezas separadas. Elige una y pulsa «Montar conjunto» para volver a unirlas.",
  changed: "El diseño ha cambiado mientras tanto. Vuelve a intentarlo.",
};
const EN: typeof ES = {
  fit: "Fit together", fitHint: "Puts the small part in its place on the large one and joins them without merging",
  mount: "Assemble", mountHint: "Joins the assembled parts, without merging, so they move together",
  separate: "Lay out in order", separateHint: "Puts the parts loose and in order on the bed, ready to print",
  look: "Look around, 360°", lookHint: "Turns the view once around the part. Esc or moving the view stops it",
  working: "Fitting…", name: "Assembly",
  fitted: "Fitted. Right-click and choose «Lay out in order» to prepare them for printing.",
  resting: "One does not go into the other, so it rests on top. If it should go in, check the clearance or use «Align faces».",
  locked: "«{name}» is locked or is a guide, so it cannot be fitted. Hide it (Ctrl+H) or unlock it, and select the two parts.",
  failed: "They could not be fitted. Try placing them by hand with «Align faces».",
  mounted: "Assembled.", separated: "Parts laid out. Select one and choose «Assemble» to join them again.",
  changed: "The design changed meanwhile. Try again.",
};
export const assemblyText = (language: string) => (language === "es" ? ES : EN);
