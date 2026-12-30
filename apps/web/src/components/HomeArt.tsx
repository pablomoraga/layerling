/** [mis-mejoras] Las ilustraciones de la entrada, dibujadas para esta versión. Se ven igual en claro y en oscuro. */
import type { ReactNode } from "react";

const INK = "#24507e", BLUE = "#2f86dd", SKY = "#a9d3f7", PAPER = "#f4f9ff", SUN = "#f6b73c", WOOD = "#f3d9ae", ROSE = "#e8746a", GREEN = "#2f9e6e", GREY = "#8fa3b8";

/** A pencil whose point is at (x, y), leaning to the right. */
const Pencil = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(45) scale(${size})`}>
    <path d="M0 0L-4-8H4z" fill={WOOD} /><path d="M0 0L-1.5-3H1.5z" fill={INK} />
    <path d="M-4-27H4V-8H-4z" fill={SUN} /><path d="M0-27H4V-8H0z" fill="#e39a1c" />
    <path d="M-4-30H4v3H-4z" fill={GREY} /><path d="M-4-32a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H-4z" fill={ROSE} />
  </g>
);
const Cube = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0-12L12-6L0 0L-12-6z" fill={SKY} /><path d="M-12-6L0 0V13L-12 7z" fill={BLUE} /><path d="M12-6L0 0V13L12 7z" fill="#1c66b4" />
  </g>
);
const Clock = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={PAPER} stroke={BLUE} strokeWidth="3" /><path d={`M0 ${-r * 0.55}V0L${r * 0.42} ${r * 0.25}`} fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
const Disk = () => (<>
  <path d="M8 6h27l7 7v27a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill={BLUE} />
  <path d="M13 6h20v12H13z" fill={PAPER} /><path d="M26 8h4v8h-4z" fill={INK} />
  <path d="M11 24h26v19H11z" fill={PAPER} /><path d="M15 29h18M15 34h18M15 39h11" stroke={GREY} strokeWidth="2" strokeLinecap="round" />
</>);
const Can = ({ y = 0 }: { y?: number }) => (<g transform={`translate(0 ${y})`}>
  <path d="M17 26h14v14a7 2.5 0 0 1-14 0z" fill={BLUE} /><path d="M24 26h7v14a7 2.5 0 0 1-7 2.5z" fill="#1c66b4" /><ellipse cx="24" cy="26" rx="7" ry="2.5" fill={SKY} />
</g>);

const ART = {
  create: <><Cube x={19} y={25} s={1.25} /><Pencil x={24} y={32} size={0.95} /></>,
  resume: <><Clock x={19} y={28} r={14} /><Pencil x={26} y={34} size={0.9} /></>,
  open: <><path d="M4 12a3 3 0 0 1 3-3h11l4 5h18a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#e39a1c" /><Cube x={24} y={20} s={0.95} /><path d="M4 23h40l-3 15a3 3 0 0 1-3 2H7a3 3 0 0 1-3-3z" fill={SUN} /></>,
  cansat: <><path d="M6 17a18 14 0 0 1 36 0q-4.5-3-9 0q-4.5-3-9 0q-4.5-3-9 0q-4.5-3-9 0z" fill={ROSE} /><path d="M15 17a9 14 0 0 1 18 0q-4.5-3-9 0q-4.5-3-9 0z" fill="#f6a59d" /><path d="M6 17L18 26M42 17L30 26M24 16V24" stroke={GREY} strokeWidth="1.4" /><Can y={2} /></>,
  electronics: <><rect x="5" y="10" width="38" height="28" rx="3" fill={GREEN} /><rect x="17" y="18" width="14" height="12" rx="1.5" fill="#1f2d3a" /><path d="M17 21h-4M17 24h-4M17 27h-4M31 21h4M31 24h4M31 27h4" stroke={WOOD} strokeWidth="1.6" /><rect x="2" y="19" width="8" height="10" rx="1" fill={GREY} /><path d="M12 13.500h24M12 34.500h24" stroke={SUN} strokeWidth="2.4" strokeDasharray="2 2.5" /></>,
  templates: <><path d="M24 17L42 25V38L24 46L6 38V25z" fill={BLUE} /><path d="M24 33L42 25V38L24 46z" fill="#1c66b4" /><path d="M24 17L42 25L24 33L6 25z" fill="#174f8c" /><path d="M24 2L42 10L24 18L6 10z" fill={SKY} /><path d="M6 10L24 18V21L6 13zM42 10L24 18V21L42 13z" fill={BLUE} /></>,
  academy: <><path d="M12 24v11q12 8 24 0V24z" fill={BLUE} /><path d="M24 8L46 19L24 30L2 19z" fill={INK} /><path d="M24 19L40 23V34" fill="none" stroke={SUN} strokeWidth="2.2" /><circle cx="40" cy="36" r="3" fill={SUN} /></>,
  bricks: <><rect x="2" y="33" width="44" height="11" rx="5.5" fill={SUN} />{[8, 18.7, 29.3, 40].map((x) => <circle key={x} cx={x} cy="38.500" r="2.800" fill={INK} />)}<path d="M24 11L42 19V27L24 35L6 27V19z" fill={BLUE} /><path d="M24 27L42 19V27L24 35z" fill="#1c66b4" /><path d="M24 11L42 19L24 27L6 19z" fill={SKY} />{[[24, 14], [33, 18], [15, 18], [24, 22]].map(([x, y]) => <g key={`${x}-${y}`}><path d={`M${x! - 4.5} ${y! - 3}v3a4.500 2 0 0 0 9 0v-3z`} fill={BLUE} /><ellipse cx={x} cy={y! - 3} rx="4.500" ry="2" fill={PAPER} /></g>)}</>,
  disk: <Disk />,
  restore: <><Disk /><circle cx="35" cy="35" r="11" fill={GREEN} /><path d="M40 36a5.5 5.5 0 1 1-2-5M39 27v5h-5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></>,
  list: <><path d="M10 4h21l8 8v32H10z" fill={PAPER} stroke={GREY} strokeWidth="1.5" /><path d="M31 4l8 8h-8z" fill={SKY} />{[19, 27, 35].map((y) => <g key={y}><rect x="15" y={y - 2.5} width="5" height="5" rx="1" fill={GREEN} /><path d={`M24 ${y}h10`} stroke={INK} strokeWidth="2.2" strokeLinecap="round" /></g>)}</>,
  versions: <><path d="M12 6h22v28H12z" fill={SKY} /><path d="M7 11h22v30H7z" fill={PAPER} stroke={GREY} strokeWidth="1.5" /><path d="M12 18h12M12 24h9" stroke={GREY} strokeWidth="2.2" strokeLinecap="round" /><Clock x={33} y={33} r={10} /></>,
  keychain: <><circle cx="12" cy="13" r="7" fill="none" stroke={GREY} strokeWidth="3" /><rect x="12" y="18" width="33" height="20" rx="5" fill={BLUE} /><circle cx="18" cy="24" r="2.5" fill={PAPER} /><path d="M23 33l4-9l4 9M24.5 30h5M35 24v9h4" fill="none" stroke={SUN} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></>,
  jar: <><path d="M9 20h30v18a15 5 0 0 1-30 0z" fill={BLUE} /><path d="M24 20h15v18a15 5 0 0 1-15 5z" fill="#1c66b4" /><path d="M8 9h32v9a16 4 0 0 1-32 0z" fill={SUN} /><ellipse cx="24" cy="9" rx="16" ry="4.5" fill="#fbd68a" /><path d="M13 14v6M19 15v6M29 15v6M35 14v6" stroke="#e39a1c" strokeWidth="1.8" /></>,
  stand: <><path d="M6 39h36v5H6z" fill="#1c66b4" /><path d="M31 39L21 10h5l12 29z" fill={BLUE} /><path d="M9 34h14v5H9z" fill={BLUE} /><path d="M12 33L6 9a2.5 2.5 0 0 1 2-3l9-2a2.5 2.5 0 0 1 3 2l6 24z" fill={INK} /><path d="M13.5 29L9 10l8.5-2l4.7 19z" fill={SKY} /></>,
  organizer: <><path d="M4 22h40v18a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill={BLUE} /><path d="M17 22h2v21h-2zM30 22h2v21h-2z" fill="#174f8c" /><circle cx="11" cy="17" r="5" fill={SUN} /><path d="M22 7h6v15h-6z" fill={GREEN} /><path d="M34 12l6-4l3 14h-8z" fill={ROSE} /><path d="M4 22h40v4H4z" fill={SKY} /></>,
  wheel: <><circle cx="24" cy="24" r="20" fill={INK} /><circle cx="24" cy="24" r="15" fill={SKY} />{[0, 60, 120, 180, 240, 300].map((turn) => <circle key={turn} cx="24" cy="15" r="3" fill={BLUE} transform={`rotate(${turn} 24 24)`} />)}<circle cx="24" cy="24" r="3.5" fill={SUN} /></>,
  caterpillar: <>{[8, 17, 26].map((x) => <circle key={x} cx={x} cy="31" r="7" fill={x === 17 ? "#3f9c5f" : GREEN} />)}<circle cx="36" cy="25" r="9" fill={GREEN} /><path d="M32 17l-3-7M40 17l3-7" stroke={INK} strokeWidth="2" strokeLinecap="round" /><circle cx="34" cy="23" r="1.800" fill={INK} /><circle cx="40" cy="23" r="1.800" fill={INK} /><path d="M33 29q4 3 7 0" fill="none" stroke={INK} strokeWidth="1.800" strokeLinecap="round" /></>,
  cookie: <><path d="M24 43C2 28 5 8 16 8q6 0 8 7q2-7 8-7c11 0 14 20-8 35z" fill={WOOD} stroke={BLUE} strokeWidth="3" /><circle cx="17" cy="19" r="2.500" fill={INK} /><circle cx="31" cy="20" r="2.500" fill={INK} /><circle cx="24" cy="30" r="2.500" fill={INK} /></>,
  hook: <><rect x="8" y="5" width="18" height="38" rx="4" fill={BLUE} /><circle cx="17" cy="11" r="2.500" fill={PAPER} /><circle cx="17" cy="37" r="2.500" fill={PAPER} /><path d="M17 27h13q9 0 9-10" fill="none" stroke={SUN} strokeWidth="6" strokeLinecap="round" /></>,
  vase: <><path d="M17 5h14q-3 8 2 13H15q5-5 2-13z" fill={SKY} /><path d="M13 23h22q5 12-5 20H18q-10-8-5-20z" fill={BLUE} /><path d="M9 20.500h30" stroke={SUN} strokeWidth="2.200" strokeDasharray="3 3" /></>,
  boardcase: <><path d="M5 25h38v14a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill={BLUE} /><rect x="10" y="17" width="28" height="12" rx="1.500" fill={GREEN} /><rect x="19" y="20" width="10" height="6" fill={INK} /><path d="M5 29h38v4H5z" fill="#1c66b4" /><path d="M7 5h34a2 2 0 0 1 2 2v4H5V7a2 2 0 0 1 2-2z" fill={SKY} /></>,
  guide: <><path d="M24 12Q14 5 3 9V39Q14 35 24 42z" fill={PAPER} stroke={BLUE} strokeWidth="2" /><path d="M24 12Q34 5 45 9V39Q34 35 24 42z" fill={SKY} stroke={BLUE} strokeWidth="2" /><path d="M8 17q6-1.5 11 1M8 24q6-1.5 11 1M29 18q5-2.5 11-1M29 25q5-2.5 11-1" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" /></>,
  teacher: <><rect x="4" y="6" width="40" height="27" rx="2.5" fill={GREEN} stroke={WOOD} strokeWidth="3" /><path d="M10 14h14M10 20h9" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /><path d="M29 26l5-11l5 11z" fill="none" stroke={SUN} strokeWidth="2.2" strokeLinejoin="round" /><path d="M17 35l-4 9M31 35l4 9" stroke={GREY} strokeWidth="3" strokeLinecap="round" /></>,
} satisfies Record<string, ReactNode>;
export type HomeArtName = keyof typeof ART;

export const HomeArt = ({ name, size = 48 }: { name: HomeArtName; size?: number }) => (
  <svg className="home-art" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">{ART[name]}</svg>
);
