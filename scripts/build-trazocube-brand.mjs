/**
 * [mis-mejoras] Dibuja el logo de TrazoCube y saca todos sus iconos. Ejecutar solo si cambia el logo:
 *   node scripts/build-trazocube-brand.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const OUT = "apps/web/public/assets/trazocube";
mkdirSync(OUT, { recursive: true });

const PRINTER = `<path d="M10 55V11a5 5 0 0 1 5-5h34a5 5 0 0 1 5 5v44" fill="none" stroke="#1f6fd0" stroke-width="6" stroke-linejoin="round"/>
  <path d="M10 17h44" stroke="#1f6fd0" stroke-width="4"/>
  <path d="M25 12h14v9l-5 6h-4l-5-6z" fill="#1553a3"/>
  <path d="M32 29l13 6.5-13 6.5-13-6.5z" fill="#a9dcff"/>
  <path d="M19 35.5L32 42v11.500H19z" fill="#6cc5ff"/>
  <path d="M45 35.5L32 42v11.500h13z" fill="#2e93f0"/>
  <path d="M19 42.500l13 6 13-6" fill="none" stroke="#fff" stroke-width="1.6" opacity=".75"/>
  <rect x="4" y="53.5" width="56" height="7" rx="3.5" fill="#1553a3"/>`.replace(/(\.\d)00\b/g, "$1");
const XMAS = `<path d="M34 9C36 1 46-1 54 3l5 10-4 1-3-5-2 1z" fill="#d93a3a"/><rect x="31" y="6" width="22" height="6" rx="3" fill="#fff" stroke="#d5e2ef" stroke-width=".8"/><circle cx="57.500" cy="14" r="3.500" fill="#fff" stroke="#d5e2ef" stroke-width=".8"/>`.replace(/(\.\d)00\b/g, "$1");
const spark = (x, y, r, colour) => `<path d="${[0, 45, 90, 135].map((a) => { const c = Math.cos((a * Math.PI) / 180) * r, s = Math.sin((a * Math.PI) / 180) * r; return `M${(x - c).toFixed(1)} ${(y - s).toFixed(1)}L${(x + c).toFixed(1)} ${(y + s).toFixed(1)}`; }).join("")}" stroke="${colour}" stroke-width="2" stroke-linecap="round"/>`;
const NEWYEAR = spark(55, 8, 7, "#f6b73c") + spark(8, 9, 5, "#e8746a") + spark(47, 24, 3.5, "#f6b73c");
const svg = (extra = "", box = "0 0 64 64") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="64" height="64" role="img" aria-label="TrazoCube">
  <title>TrazoCube</title>
  ${PRINTER}${extra}
</svg>
`;
writeFileSync(`${OUT}/trazocube-logo.svg`, svg());
writeFileSync(`${OUT}/trazocube-logo-xmas.svg`, svg(XMAS));
writeFileSync(`${OUT}/trazocube-logo-newyear.svg`, svg(NEWYEAR));

const png = (size, share, background) => {
  const inner = Math.round(size * share);
  const mark = svg().replace('width="64" height="64"', `x="${(size - inner) / 2}" y="${(size - inner) / 2}" width="${inner}" height="${inner}"`);
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${background ? `<rect width="100%" height="100%" fill="${background}"/>` : ""}${mark}</svg>`)).png().toBuffer();
};
writeFileSync(`${OUT}/trazocube-icon-192.png`, await png(192, 0.94));
writeFileSync(`${OUT}/trazocube-icon-512.png`, await png(512, 0.94));
writeFileSync(`${OUT}/trazocube-icon-maskable-512.png`, await png(512, 0.58, "#f4f8fd"));
writeFileSync(`${OUT}/apple-touch-icon.png`, await png(180, 0.72, "#f4f8fd"));

// favicon.ico: una sola imagen PNG de 48 px dentro del contenedor ICO.
const small = await png(48, 1);
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 48; head[7] = 48;
head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(small.length, 14); head.writeUInt32LE(22, 18);
writeFileSync("apps/web/public/favicon.ico", Buffer.concat([head, small]));

const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640"><rect width="100%" height="100%" fill="#f4f8fd"/>${svg().replace('width="64" height="64"', 'x="120" y="170" width="300" height="300"')}
<g font-family="Arial, Helvetica, sans-serif" fill="#1c3a5c"><text x="490" y="320" font-size="112" font-weight="700">Trazo<tspan fill="#1f6fd0">Cube</tspan></text><text x="494" y="385" font-size="38">CAD 3D fácil para impresión 3D</text><text x="494" y="450" font-size="28" fill="#526b85">Versión independiente basada en layerling</text></g></svg>`;
writeFileSync(`${OUT}/trazocube-social.png`, await sharp(Buffer.from(card)).png().toBuffer());
