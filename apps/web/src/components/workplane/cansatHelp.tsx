/** [mis-mejoras] Los textos y dibujos de las ayudas emergentes del panel CanSat. Los dibujos son esquemas, no a escala. */
import type { ReactNode } from "react";
import type { HelpEntry } from "@/components/workplane/HoverHelp";
import type { CanModel, Closure } from "@/lib/cansat/cansatParts";
import type { Language } from "@/lib/i18n";

export type ClosureHelpId = Closure | "integrated";
type Words = { name: string; line: string; text: string; tip: string };

const CLOSURE_ES: Record<ClosureHelpId, Words> = {
  integrated: { name: "Fondo integrado", line: "Sin tapa: el fondo es parte de la lata", text: "La lata se imprime cerrada por abajo. Es lo más resistente, pero solo se accede por arriba.", tip: "Si las pilas van abajo, comprueba que puedes cambiarlas." },
  press: { name: "A presión", line: "Encaja por rozamiento", text: "Un tapón entra en la lata y se sujeta solo por el roce. Se imprime fácil, pero puede soltarse.", tip: "No cuelgues de ella el paracaídas sin otra sujeción." },
  thread: { name: "Rosca", line: "Se enrosca dentro de la lata", text: "Reparte el esfuerzo por toda la vuelta. Es buena opción para la tapa de la que cuelga el paracaídas.", tip: "Imprime la lata y la tapa de pie." },
  bayonet: { name: "Bayoneta", line: "Cierra con un giro corto", text: "Unas pestañas entran y se bloquean al girar. Se abre y cierra rápido, aunque la tapa va por fuera y ocupa más.", tip: "Mira que el conjunto no pase de 66 mm." },
  click: { name: "Clic", line: "Bultos que encajan en la pared", text: "Es una tapa a presión con pequeños bultos que entran en huecos de la lata. Se abre sin herramientas.", tip: "Los bultos se gastan: ten una tapa de repuesto." },
  hooks: { name: "Ganchos a presión", line: "Cuatro dientes que entran en ventanas", text: "Cuatro patas flexibles se doblan al entrar y sus dientes se quedan en unas ventanas de la lata. No sobresalen, y se abre empujando los dientes desde fuera.", tip: "Haz antes el anillo de prueba. Para colgar el paracaídas, mejor rosca, bayoneta o tornillos." },
  screws: { name: "Tornillos", line: "Fija la tapa con tornillos", text: "Es el cierre más seguro ante sacudidas. Necesitas destornillador para abrirlo.", tip: "Atornilla sin forzar: el plástico se pasa de rosca." },
};
const CLOSURE_EN: Record<ClosureHelpId, Words> = {
  integrated: { name: "Built-in floor", line: "No lid: the floor is part of the can", text: "The can is printed closed underneath. It is the strongest, but you only get in from above.", tip: "If the batteries sit low, check that you can change them." },
  press: { name: "Press fit", line: "Held by friction", text: "A plug goes into the can and only friction holds it. Easy to print, but it can come loose.", tip: "Do not hang the parachute from it without another fixing." },
  thread: { name: "Thread", line: "Screws into the can", text: "It spreads the load all the way round. A good choice for the lid the parachute hangs from.", tip: "Print the can and the lid upright." },
  bayonet: { name: "Bayonet", line: "Locks with a short turn", text: "Lugs go in and lock as you turn. Quick to open and close, but the cap goes outside and takes more room.", tip: "Check that it all stays within 66 mm." },
  click: { name: "Click", line: "Bumps that snap into the wall", text: "A press-fit lid with small bumps that enter dimples in the can. It opens without tools.", tip: "The bumps wear out: keep a spare lid." },
  hooks: { name: "Snap hooks", line: "Four teeth that enter windows", text: "Four springy arms bend on the way in and their teeth stay in windows of the can. Nothing sticks out, and it opens by pushing the teeth from outside.", tip: "Make the test ring first. To hang the parachute, a thread, bayonet or screws are better." },
  screws: { name: "Screws", line: "Fixes the lid with screws", text: "The safest closure against shaking. You need a screwdriver to open it.", tip: "Do not overtighten: plastic strips." },
};
const MODEL_ES: Record<CanModel, Words> = {
  plain: { name: "Lisa", line: "Pared cerrada", text: "Protege la electrónica y es la más fácil de imprimir. Sirve con todos los cierres.", tip: "Si mides el aire, haz una entrada para el sensor." },
  soda: { name: "Tipo refresco", line: "Cuello estrecho, como una lata", text: "Tiene la forma de una lata de bebida. El cuello deja menos sitio para meter las placas.", tip: "Comprueba que tu placa pasa por el cuello." },
  perforated: { name: "Perforada", line: "Pared con agujeros", text: "Deja pasar el aire, útil para medir temperatura y presión, y pesa menos.", tip: "Cuanto más fino el nervio, más frágil la lata." },
  cage: { name: "Jaula", line: "Estructura ligera y abierta", text: "Es la más ligera y deja ver el interior, pero protege poco en el aterrizaje.", tip: "Sujeta bien los cables para que no salgan." },
};
const MODEL_EN: Record<CanModel, Words> = {
  plain: { name: "Plain", line: "Closed wall", text: "It protects the electronics and is the easiest to print. It takes every closure.", tip: "If you measure the air, make an opening for the sensor." },
  soda: { name: "Soda can", line: "Narrow neck, like a drinks can", text: "It has the shape of a drinks can. The neck leaves less room to put the boards in.", tip: "Check that your board goes through the neck." },
  perforated: { name: "Perforated", line: "Wall with holes", text: "It lets the air through, useful for temperature and pressure, and weighs less.", tip: "The thinner the rib, the weaker the can." },
  cage: { name: "Cage", line: "Light, open structure", text: "The lightest, and you can see inside, but it protects little on landing.", tip: "Tie the cables down so they stay in." },
};

const Drawing = ({ children }: { children: ReactNode }) => <svg className="hover-help-picture" viewBox="0 0 160 84" aria-hidden="true">{children}</svg>;
/** The can cut through the middle: two walls, and a floor when it has one. */
const Walls = ({ top = 34 }: { top?: number }) => <path className="can" d={`M36 ${top}h8V84h-8zM116 ${top}h8V84h-8z`} />;
const teeth = (x: number, side: 1 | -1) => `M${x} 40${[0, 1, 2, 3].map(() => `l${4 * side} 4l${-4 * side} 4`).join("")}`;

const CLOSURE_PICTURE: Record<ClosureHelpId, ReactNode> = {
  integrated: <Drawing><path className="can" d="M36 6h8V64h72V6h8V74H36z" /></Drawing>,
  press: <Drawing><Walls /><path className="lid" d="M36 12h88v8H36zM46 20h8v20h-8zM106 20h8v20h-8z" /><path className="move" d="M80 26v24m-5-6l5 6l5-6" /></Drawing>,
  thread: <Drawing><Walls /><path className="lid" d="M36 24h88v8H36zM48 32h64v42H48z" /><path className="edge" d={`${teeth(48, -1)}${teeth(112, 1)}`} /><path className="move" d="M58 14c10-8 34-8 44 0m-7-1l7 1l0-7" /></Drawing>,
  bayonet: <Drawing><path className="can" d="M40 30h80v54H40z" /><path className="lid" d="M32 10h96v8H32z" /><path className="edge" d="M62 30v22h26v-8" /><circle className="lid" cx={88} cy={47} r={5} /><path className="move" d="M66 60h22m-6-5l6 5l-6 5" /></Drawing>,
  click: <Drawing><Walls /><path className="lid" d="M36 24h88v8H36zM46 32h7v28h-7zM107 32h7v28h-7z" /><circle className="lid" cx={45} cy={52} r={4} /><circle className="lid" cx={115} cy={52} r={4} /></Drawing>,
  hooks: <Drawing><path className="can" d="M36 34h8v16h-8zM36 64h8v20h-8zM116 34h8v16h-8zM116 64h8v20h-8z" /><path className="lid" d="M36 24h88v8H36zM46 32h6v32h-6zM108 32h6v32h-6z" /><path className="lid" d="M46 52l-8 1v3l8 8zM114 52l8 1v3l-8 8z" /><path className="move" d="M14 57h16m-6-5l6 5l-6 5M146 57h-16m6-5l-6 5l6 5" /></Drawing>,
  screws: <Drawing><path className="can" d="M36 34h20V84H36zM104 34h20V84h-20z" /><path className="lid" d="M36 24h88v8H36z" /><path className="metal" d="M39 16h14v7H39zM43 23h6v36h-6zM107 16h14v7h-14zM111 23h6v36h-6z" /></Drawing>,
};
const MODEL_PICTURE: Record<CanModel, ReactNode> = {
  plain: <Drawing><path className="can" d="M56 6h48v72H56z" /></Drawing>,
  soda: <Drawing><path className="can" d="M62 6h36l6 12v52l-6 8H62l-6-8V18z" /></Drawing>,
  perforated: <Drawing><path className="can" d="M56 6h48v72H56z" />{[0, 1, 2, 3].flatMap((row) => [0, 1, 2].map((column) => <circle key={`${row}-${column}`} className="gap" cx={66 + column * 14} cy={21 + row * 14} r={4.5} />))}</Drawing>,
  cage: <Drawing><path className="can" fillRule="evenodd" d="M56 6h48v72H56zM62 14v26h15V14zM83 14v26h15V14zM62 46v24h15V46zM83 46v24h15V46z" /></Drawing>,
};

export type ClosureFacts = { gapMm: number; axialGapMm: number; bumpMm: number; pitchMm: number; turns: number; screw: string; bayonetMaxMm: number };

export function closureHelp(language: Language, id: ClosureHelpId, facts: ClosureFacts, fmt: (value: number, digits: number) => string, tryIt?: { run: () => void; disabled: boolean }): HelpEntry {
  const es = language === "es";
  const words = (es ? CLOSURE_ES : CLOSURE_EN)[id];
  const mm = (value: number) => `${fmt(value, 2).replace(/([.,]\d)0$/, "$1")} mm`;
  const gap = mm(facts.gapMm);
  const rows: [string, string][] = id === "integrated" ? [] : [[es ? "Holgura por lado" : "Gap per side", gap]];
  if (id === "thread") rows.push([es ? "Rosca" : "Thread", `${mm(facts.pitchMm)} × ${fmt(facts.turns, 1)} ${es ? "vueltas" : "turns"}`]);
  if (id === "bayonet") rows.push([es ? "Holgura vertical" : "Gap up and down", mm(facts.axialGapMm)], [es ? "Lata, como máximo" : "Can, at most", `Ø${mm(facts.bayonetMaxMm)}`]);
  if (id === "click") rows.push([es ? "Alto del bulto" : "Bump height", mm(facts.bumpMm)]);
  if (id === "screws") rows.push([es ? "Tornillo" : "Screw", facts.screw]);
  return {
    name: words.name,
    line: id === "integrated" ? words.line : `${words.line} · ${gap}`,
    text: `${words.text} ${words.tip}`,
    picture: CLOSURE_PICTURE[id],
    facts: rows,
    tryIt: tryIt && id !== "integrated" ? { ...tryIt, label: es ? "Probar con un anillo en el diseño" : "Try it on a test ring in the design" } : undefined,
  };
}

export function modelHelp(language: Language, id: CanModel, tryIt?: { run: () => void; disabled: boolean }): HelpEntry {
  const es = language === "es";
  const words = (es ? MODEL_ES : MODEL_EN)[id];
  return { name: words.name, line: words.line, text: `${words.text} ${words.tip}`, picture: MODEL_PICTURE[id], tryIt: tryIt ? { ...tryIt, label: es ? "Probar en el diseño" : "Try it in the design" } : undefined };
}
