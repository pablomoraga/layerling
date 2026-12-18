#!/usr/bin/env node
/*
 * [mis-mejoras] Tema azul por defecto.
 *
 * Genera apps/web/src/app/blue-theme.generated.css a partir de las mismas hojas
 * de estilo que usa scripts/generate-graphite-theme.mjs. Cada declaración de
 * color se repite, con los tonos cálidos (naranja, marrón, beige, crema) girados
 * hacia el azul, bajo un selector que solo coincide con los temas Claro y Oscuro
 * normales (sin data-palette, es decir, ni Graphite ni Silver) y con la misma
 * especificidad que el original. Como layout.tsx importa este archivo el último,
 * cada declaración repetida gana a su original y a nada más.
 *
 * Se mantienen tal cual: grises, rojos (errores, eje X), verdes, amarillos
 * intensos (avisos) y los colores de filamento de las piezas (--filament-*),
 * salvo el color principal (--filament-cobalt), que pasa a azul.
 *
 * Se genera en cada npm run dev / build / export y no se guarda en Git, así que
 * sigue automáticamente los cambios de color que vengan de upstream.
 * Con el servidor en marcha:  npm run theme:blue
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GRAPHITE_SOURCES } from "./generate-graphite-theme.mjs";

export const BLUE_TARGET = "apps/web/src/app/blue-theme.generated.css";

const DARK_PREFIX = 'html[data-theme="dark"]';
const LIGHT_PREFIX = 'html[data-theme="light"]';
const COLOR_PATTERN = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|rgba?\([^)]*\)/g;
const COLOR_PROPERTY = /^(?:--.+|color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|filter|caret-color|accent-color|text-decoration(?:-color)?|column-rule(?:-color)?|stop-color|flood-color|lighting-color)$/;

/* ---------- color ---------- */

function toHsl(r, g, b) {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

function fromHsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
}

/**
 * Un tono cálido pasa a azul conservando su claridad; cualquier otro devuelve
 * null y se queda como estaba. Naranja/marrón/beige (12°–40°) siempre; de 40° a
 * 65° solo los apagados (beige, caqui), porque los amarillos vivos son avisos.
 */
export function blueShift(r, g, b) {
  const { h, s, l } = toHsl(r, g, b);
  if (s < 0.02 || l > 0.985 || l < 0.02) return null;
  // Los muy claros (crema, marfil) también: como fondo no avisan de nada.
  const warm = (h >= 12 && h < 40) || (h >= 40 && h <= 65 && (s < 0.55 || l >= 0.9));
  if (!warm) return null;
  // 12° → 204°, 65° → 220°: azul cielo a azul acero, nunca violeta ni cian.
  const hue = 204 + ((Math.min(h, 65) - 12) / 53) * 16;
  // Los neutros cálidos muy saturados (crema, arena) quedarían chillones en azul.
  const saturation = s < 0.6 ? s * 0.8 : Math.min(s, 0.85);
  return fromHsl(hue, saturation, l);
}

const hex2 = (v) => v.toString(16).padStart(2, "0");

export function blueColors(value) {
  return value.replace(COLOR_PATTERN, (match) => {
    if (match.startsWith("#")) {
      let digits = match.slice(1);
      if (digits.length <= 4) digits = [...digits].map((d) => d + d).join("");
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
      const blue = blueShift(r, g, b);
      return blue ? `#${blue.map(hex2).join("")}${digits.slice(6, 8)}` : match;
    }
    const parts = match.slice(match.indexOf("(") + 1, -1).split(",").map((p) => p.trim());
    if (parts.length < 3 || parts.slice(0, 3).some((p) => !/^[0-9.]+$/.test(p))) return match;
    const blue = blueShift(Number(parts[0]), Number(parts[1]), Number(parts[2]));
    if (!blue) return match;
    return parts.length === 4 ? `rgba(${blue.join(", ")}, ${parts[3]})` : `rgb(${blue.join(", ")})`;
  });
}

/* ---------- selectores ---------- */

/** El mismo selector, solo en el tema indicado sin paleta, con la misma especificidad. */
function blueSelector(selector, theme) {
  const prefix = `html[data-theme="${theme}"]`;
  if (selector.startsWith(prefix)) return `${prefix}:where(:not([data-palette]))${selector.slice(prefix.length)}`;
  const root = /^(:root|html)(?=$|[\s.#[:>+~])/.exec(selector);
  const condition = `[data-theme="${theme}"]:not([data-palette])`;
  if (root) return `${root[1]}:where(${condition})${selector.slice(root[1].length)}`;
  return `:where(html${condition}) ${selector}`;
}

/* ---------- lectura del CSS (igual que el generador de Graphite) ---------- */

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}

function skipCommentOrString(css, cursor) {
  if (css.startsWith("/*", cursor)) {
    const end = css.indexOf("*/", cursor + 2);
    return end < 0 ? css.length : end + 2;
  }
  const quote = css[cursor];
  if (quote === '"' || quote === "'") {
    let i = cursor + 1;
    while (i < css.length) {
      if (css[i] === "\\") i += 2;
      else if (css[i] === quote) return i + 1;
      else i += 1;
    }
    return css.length;
  }
  return -1;
}

function blocks(css) {
  const result = [];
  let index = 0;
  while (index < css.length) {
    let open = -1;
    let scan = index;
    while (scan < css.length) {
      const next = skipCommentOrString(css, scan);
      if (next >= 0) { scan = next; continue; }
      if (css[scan] === "{") { open = scan; break; }
      scan += 1;
    }
    if (open < 0) break;
    const prelude = stripComments(css.slice(index, open)).trim();
    let depth = 1;
    let cursor = open + 1;
    while (depth > 0 && cursor < css.length) {
      const next = skipCommentOrString(css, cursor);
      if (next >= 0) { cursor = next; continue; }
      if (css[cursor] === "{") depth += 1;
      else if (css[cursor] === "}") depth -= 1;
      cursor += 1;
    }
    result.push([prelude, css.slice(open + 1, depth === 0 ? cursor - 1 : cursor)]);
    index = cursor;
  }
  return result;
}

function splitSelectors(prelude) {
  const selectors = [];
  let depth = 0;
  let current = "";
  for (const c of prelude) {
    if (c === "(" || c === "[") depth += 1;
    if (c === ")" || c === "]") depth -= 1;
    if (c === "," && depth === 0) { selectors.push(current.trim()); current = ""; } else current += c;
  }
  if (current.trim()) selectors.push(current.trim());
  return selectors;
}

function declarations(body) {
  const result = [];
  let depth = 0;
  let current = "";
  for (const c of stripComments(body)) {
    if (c === "(") depth += 1;
    if (c === ")") depth -= 1;
    if (c === ";" && depth === 0) { result.push(current.trim()); current = ""; } else current += c;
  }
  if (current.trim()) result.push(current.trim());
  return result
    .filter((d) => d.includes(":"))
    .map((d) => {
      const colon = d.indexOf(":");
      return [d.slice(0, colon).trim(), d.slice(colon + 1).trim()];
    });
}

const oneLine = (text) => text.replace(/\s*\n\s*/g, " ");

function transform(css, theme) {
  const excluded = theme === "light" ? DARK_PREFIX : LIGHT_PREFIX;
  const out = [];
  for (const [prelude, body] of blocks(css)) {
    if (prelude.startsWith("@media") || prelude.startsWith("@supports") || prelude.startsWith("@container")) {
      const inner = transform(body, theme);
      if (inner.length) out.push(`${oneLine(prelude)}{${inner.join("")}}`);
      continue;
    }
    if (prelude.startsWith("@")) continue;
    const selectors = splitSelectors(prelude).filter((s) => !s.startsWith(excluded));
    if (!selectors.length) continue;
    const changed = declarations(body)
      .filter(([property]) => !property.startsWith("--filament-") || property === "--filament-cobalt")
      .filter(([property, value]) => {
        COLOR_PATTERN.lastIndex = 0;
        return COLOR_PROPERTY.test(property) || COLOR_PATTERN.test(value);
      })
      .map(([property, value]) => [property, oneLine(value), oneLine(blueColors(value))])
      // Solo lo que de verdad cambia: el resto ya lo da la hoja original.
      .filter(([, before, after]) => before !== after);
    if (!changed.length) continue;
    out.push(
      `${selectors.map((s) => blueSelector(oneLine(s), theme)).join(",")}{`
      + changed.map(([property, , after]) => `${property}:${after}`).join(";")
      + "}",
    );
  }
  return out;
}

export function blueThemeCss(sourceCss) {
  return [
    "/*",
    " * Generado por scripts/generate-blue-theme.mjs en cada dev/build/export.",
    " * No editar a mano; no se guarda en Git.",
    " */",
    transform(sourceCss, "light").join("\n"),
    transform(sourceCss, "dark").join("\n"),
    "",
  ].join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const sources = GRAPHITE_SOURCES.map((source) => readFileSync(path.join(root, source), "utf8")).join("\n");
  writeFileSync(path.join(root, BLUE_TARGET), blueThemeCss(sources));
  console.log(`Wrote ${BLUE_TARGET}`);
}
