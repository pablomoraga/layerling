/** [mis-mejoras] Infografías del espacio del profesor, dibujadas en SVG con los colores de la interfaz. */
import type { Closure } from "@/lib/teacher/teacherContent";

function Badge({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="13" className="tf-main" />
      <text x={x} y={y + 5} textAnchor="middle" className="tf-badge">{n}</text>
    </g>
  );
}

/** La pantalla del editor con sus zonas numeradas, en el orden de SCREEN_ZONES. */
export function ScreenMap() {
  return (
    <svg viewBox="0 0 640 380" role="img" aria-label="Mapa de la pantalla con seis zonas numeradas">
      <rect x="1" y="1" width="638" height="378" rx="12" className="tf-paper" />
      <rect x="14" y="14" width="612" height="28" rx="6" className="tf-soft" />
      {["Editor 3D", "Boceto", "CanSat", "Plantillas"].map((name, i) => (
        <g key={name}><rect x={60 + i * 82} y="18" width="76" height="20" rx="5" className={i ? "tf-paper" : "tf-main"} />
          <text x={98 + i * 82} y="32" textAnchor="middle" className={i ? "tf-small" : "tf-small-inv"}>{name}</text></g>
      ))}
      <rect x="14" y="48" width="612" height="40" rx="6" className="tf-soft" />
      {Array.from({ length: 13 }, (_, i) => <rect key={i} x={60 + i * 42} y="56" width="24" height="24" rx="5" className="tf-paper" />)}
      <path d="M60 122l20-10 20 10v24l-20 10-20-10z" className="tf-tint" /><path d="M60 122l20 10 20-10M80 132v24" className="tf-line" />
      {[0, 1, 2].map((i) => <rect key={i} x="52" y={172 + i * 16} width="72" height="10" rx="5" className="tf-soft" />)}
      <path d="M160 300l130-70 150 60-130 74z" className="tf-tint" />
      <path d="M203 277l150 62M247 253l150 62M210 320l130-72M260 340l130-72" className="tf-grid" />
      <path d="M268 250l34-17 34 17v38l-34 17-34-17z" className="tf-main" /><path d="M268 250l34 17 34-17M302 267v38" className="tf-line-inv" />
      <rect x="488" y="104" width="138" height="222" rx="8" className="tf-soft" />
      {["Longitud", "Anchura", "Altura", "Color"].map((name, i) => (
        <g key={name}><text x="500" y={156 + i * 40} className="tf-small">{name}</text><rect x="560" y={143 + i * 40} width="54" height="18" rx="4" className="tf-paper" /></g>
      ))}
      <rect x="14" y="342" width="612" height="24" rx="6" className="tf-soft" />
      <rect x="272" y="346" width="96" height="16" rx="8" className="tf-paper" /><text x="320" y="358" textAnchor="middle" className="tf-small">Guía rápida</text>
      <Badge x={36} y={28} n={1} /><Badge x={36} y={68} n={2} /><Badge x={36} y={134} n={3} />
      <Badge x={180} y={250} n={4} /><Badge x={604} y={124} n={5} /><Badge x={252} y={354} n={6} />
    </svg>
  );
}

/** Sólido menos hueco igual a pieza: la idea de la que sale todo lo demás. */
export function HoleFlow() {
  return (
    <svg viewBox="0 0 640 190" role="img" aria-label="Un sólido menos un hueco, agrupados, dan una pieza con agujero">
      <rect x="30" y="50" width="130" height="80" rx="8" className="tf-main" />
      <text x="195" y="103" textAnchor="middle" className="tf-sign">−</text>
      <circle cx="270" cy="90" r="32" className="tf-hole" />
      <text x="345" y="103" textAnchor="middle" className="tf-sign">=</text>
      <path fillRule="evenodd" d="M398 50h194a8 8 0 0 1 8 8v64a8 8 0 0 1-8 8H398a8 8 0 0 1-8-8V58a8 8 0 0 1 8-8zM495 58a32 32 0 1 0 .1 0z" className="tf-main" />
      <text x="95" y="160" textAnchor="middle" className="tf-label">Sólido (S)</text>
      <text x="270" y="160" textAnchor="middle" className="tf-label">Hueco (H)</text>
      <text x="495" y="160" textAnchor="middle" className="tf-label">Agrupados (Ctrl+G)</text>
    </svg>
  );
}

/** Tres voladizos: vertical, a 45° y horizontal. */
export function OverhangFigure() {
  return (
    <svg viewBox="0 0 640 210" role="img" aria-label="Una pared vertical y una inclinada 45 grados se imprimen solas; una horizontal en el aire necesita soportes">
      <path d="M20 170h180M230 170h180M440 170h180" className="tf-line" />
      <path d="M90 60h40v110H90z" className="tf-main" />
      <path d="M270 170V120l60-60h40v50l-60 60z" className="tf-main" />
      <path d="M480 60h110v26h-70v84h-40z" className="tf-main" />
      <path d="M545 90v78M560 90v78M575 90v78" className="tf-dash" />
      <text x="110" y="40" textAnchor="middle" className="tf-ok">✓ Vertical</text>
      <text x="320" y="40" textAnchor="middle" className="tf-ok">✓ Hasta 45°</text>
      <text x="530" y="40" textAnchor="middle" className="tf-bad">✕ En el aire</text>
      <text x="110" y="195" textAnchor="middle" className="tf-label">Sale sola</text>
      <text x="320" y="195" textAnchor="middle" className="tf-label">Sale sola</text>
      <text x="530" y="195" textAnchor="middle" className="tf-label">Necesita soportes</text>
    </svg>
  );
}

/** El CanSat desmontado, a escala, con sus cotas. */
export function CansatExploded() {
  return (
    <svg viewBox="0 0 640 520" role="img" aria-label="CanSat desmontado: paracaídas, tapa, electrónica y lata, con 66 milímetros de diámetro y 115 de alto">
      <path d="M190 90a130 70 0 0 1 260 0q-32-16-65 0-32-16-65 0-32-16-65 0-32-16-65 0z" className="tf-tint" />
      <path d="M190 90l104 78M255 90l48 78M385 90l-48 78M450 90l-104 78" className="tf-line" />
      <ellipse cx="320" cy="172" rx="66" ry="13" className="tf-main" /><path d="M254 172v14a66 13 0 0 0 132 0v-14" className="tf-main" />
      <circle cx="298" cy="172" r="4" className="tf-dot" /><circle cx="342" cy="172" r="4" className="tf-dot" />
      <rect x="282" y="212" width="76" height="26" rx="4" className="tf-soft tf-stroke" /><text x="320" y="230" textAnchor="middle" className="tf-small">Sensores</text>
      <rect x="282" y="242" width="76" height="26" rx="4" className="tf-soft tf-stroke" /><text x="320" y="260" textAnchor="middle" className="tf-small">Pilas</text>
      <path d="M254 296v190a66 13 0 0 0 132 0V296" className="tf-main" /><ellipse cx="320" cy="296" rx="66" ry="13" className="tf-tint tf-stroke" />
      <path d="M414 296v190M406 296h16M406 486h16" className="tf-line" /><text x="430" y="386" className="tf-label">Montado: 115 mm máx.</text>
      <path d="M254 508h132M254 501v14M386 501v14" className="tf-line" /><text x="400" y="513" className="tf-label">Ø 66 mm máx.</text>
      <text x="470" y="70" className="tf-label">Paracaídas</text>
      <text x="400" y="184" className="tf-label">Tapa con pasos de cuerda</text>
      <text x="376" y="244" className="tf-label">Interior: lo pesado, abajo</text>
      <text x="238" y="386" textAnchor="end" className="tf-label">Lata</text>
    </svg>
  );
}

/** Cada cierre en corte: la tapa arriba y la lata debajo. */
export function ClosureFigure({ id }: { id: Closure["id"] }) {
  return (
    <svg viewBox="0 0 200 130" role="img" aria-label={`Corte del cierre ${id}`}>
      <path d="M40 62v60h120V62h-12v48H52V62z" className="tf-tint tf-stroke" />
      {id === "bayonet"
        ? <path d="M22 26h156v52h-12V42H34v36H22z" className="tf-main" />
        : <path d="M40 26h120v14h-14v34h-12V40H66v34H54V40H40z" className="tf-main" />}
      {id === "thread" ? <path d="M50 48l7 4M50 57l7 4M50 66l7 4M150 48l-7 4M150 57l-7 4M150 66l-7 4" className="tf-accent" /> : null}
      {id === "bayonet" ? <><rect x="32" y="64" width="9" height="7" className="tf-accent-fill" /><rect x="159" y="64" width="9" height="7" className="tf-accent-fill" /><path d="M80 14a26 8 0 0 1 40 0m0 0l-8-1m8 1l1-8" className="tf-accent" /></> : null}
      {id === "click" ? <><circle cx="53" cy="68" r="5" className="tf-accent-fill" /><circle cx="147" cy="68" r="5" className="tf-accent-fill" /><path d="M100 2v14m-5-5l5 6 5-6" className="tf-accent" /></> : null}
      {id === "hooks" ? <path d="M66 74v26l-14 0M134 74v26l14 0M52 94h-8M148 94h8" className="tf-accent" /> : null}
      {id === "screws" ? <><path d="M60 14v66M140 14v66M53 14h14M133 14h14" className="tf-accent" /></> : null}
    </svg>
  );
}
