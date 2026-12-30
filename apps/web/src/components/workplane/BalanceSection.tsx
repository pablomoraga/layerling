"use client";

/** [mis-mejoras] La sección «Equilibrio» del panel CanSat: dónde queda el centro de gravedad. */
import { useMemo, type ReactNode } from "react";
import { DecimalInput, fmt } from "@/components/workplane/CansatPanel";
import { balance, balanceText, ballastPlace, type CanStand, type Load } from "@/lib/cansat/balance";
import { centreMarks, cansatLoads, canStand } from "@/lib/cansat/balanceShapes";
import { useLanguage } from "@/lib/useLanguage";
import type { WorkplaneShape } from "@/types/layerling";

const RED = "#d6342c";
const GREEN = "#1f9254";

function Picture({ can, loads, centre, ballast, text }: {
  can: CanStand; loads: readonly Load[]; centre: { x: number; y: number; z: number }; ballast: { x: number; z: number } | null; text: { front: string; above: string; picture: string };
}) {
  const r = can.radius;
  const h = can.top - can.bottom;
  const dot = (grams: number) => Math.max(1.5, Math.min(7, Math.sqrt(grams)));
  const cross = (x: number, y: number) => (
    <g stroke={RED} strokeWidth={1.2}>
      <line x1={x - 7} x2={x + 7} y1={y} y2={y} /><line x1={x} x2={x} y1={y - 7} y2={y + 7} /><circle cx={x} cy={y} r={3} fill={RED} stroke="var(--surface, #fff)" />
    </g>
  );
  return (
    <svg className="balance-picture" role="img" aria-label={text.picture} viewBox={`0 0 180 ${h + 28}`}>
      <g transform={`translate(45 ${h + 8})`}>
        <rect x={-r} y={-h} width={2 * r} height={h} rx={2} className="balance-can" />
        <line x1={0} x2={0} y1={-h - 6} y2={4} className="balance-axis" />
        {loads.map((load, i) => <circle key={i} cx={load.at[0] - can.x} cy={can.bottom - load.at[1]} r={dot(load.grams)} className="balance-load" />)}
        {cross(centre.x, -centre.y)}
        <text y={16}>{text.front}</text>
      </g>
      <g transform={`translate(135 ${h + 8 - r})`}>
        <circle r={r} className="balance-can" />
        <line x1={-r} x2={r} y1={0} y2={0} className="balance-axis" /><line x1={0} x2={0} y1={-r} y2={r} className="balance-axis" />
        {loads.map((load, i) => <circle key={i} cx={load.at[0] - can.x} cy={load.at[2] - can.z} r={dot(load.grams)} className="balance-load" />)}
        {ballast ? <circle cx={ballast.x} cy={ballast.z} r={4} fill={GREEN} /> : null}
        {cross(centre.x, centre.z)}
        <text y={r + 16}>{text.above}</text>
      </g>
    </svg>
  );
}

export function BalanceSection({ shapes, printed, failed, electronicsG, ballastG, restAt, onRestAt, onSetMarks, status }: {
  shapes: readonly WorkplaneShape[];
  /** The printed bodies as measured; null while they are. */
  printed: readonly Load[] | null;
  failed: boolean;
  electronicsG: number;
  ballastG: number;
  restAt: number;
  onRestAt: (value: number) => void;
  /** Puts these marks in place of the ones there, as one undo step. */
  onSetMarks: (marks: WorkplaneShape[], message: string) => void;
  status: (ok: boolean, message: string, soft?: boolean) => ReactNode;
}) {
  const text = balanceText(useLanguage());
  const can = useMemo(() => canStand(shapes), [shapes]);
  const loads = useMemo(() => (can && printed ? cansatLoads(shapes, printed, can) : null), [shapes, printed, can]);
  const drawnG = loads?.ownG ?? 0;
  const restG = Math.max(0, electronicsG - drawnG);
  const state = can && loads ? balance(loads.loads, { grams: restG, heightMm: restAt }, can) : null;
  const ballast = state && can ? ballastPlace(state, ballastG, can) : null;
  const centred = Boolean(state && state.offsetMm < 0.5);
  const marked = shapes.some((shape) => shape.cansatRole === "cog");
  return (
    <details className="cansat-section" data-testid="cansat-balance">
      <summary>{text.title}</summary>
      {!can ? <p className="cansat-hint">{text.empty}</p> : failed ? <p className="cansat-hint">{text.failed}</p> : !state || !loads ? <p className="cansat-hint">{text.busy}</p> : (<>
        <Picture can={can} loads={[...loads.loads.filter((load) => Math.hypot(load.at[0] - can.x, load.at[2] - can.z) <= can.radius + 3), ...(restG > 0 ? [{ grams: restG, at: [can.x, can.bottom + restAt, can.z] as Load["at"] }] : [])]}
          centre={{ x: state.offX, y: state.heightMm, z: state.offZ }} ballast={ballast && !centred ? ballast : null} text={text} />
        <dl className="cansat-figures" data-testid="cansat-balance-figures">
          <dt>{text.height}</dt><dd>{fmt(state.heightMm, 0)} mm</dd>
          <dt>{text.offset}</dt><dd>{fmt(state.offsetMm, 1)} mm</dd>
          <dt>{text.mass}</dt><dd>{fmt(state.massG, 0)} g</dd>
        </dl>
        {status(state.hangs === "ok", (state.hangs === "ok" ? text.ok : text.tilts).replace("{tilt}", () => fmt(state.tiltDeg, 0)), true)}
        {status(state.low, state.low ? text.low : text.high, true)}
        {ballast ? <p className="cansat-hint">{(centred ? text.ballastMiddle : ballast.enough ? text.ballast : text.ballastPart).replace("{grams}", () => fmt(ballastG, 0)).replace("{radius}", () => fmt(ballast.radiusMm, 0))}</p> : null}
        {state.outside ? status(false, state.outside === 1 ? text.outsideOne : text.outside.replace("{count}", String(state.outside)), true) : null}
        {restG > 0 ? (<>
          <p className="cansat-hint">{text.rest.replace("{grams}", () => fmt(restG, 0))}</p>
          <div className="cansat-grid">
            <label className="cansat-field"><span>{text.restAt}</span><span className="cansat-input"><DecimalInput value={restAt} min={0} max={115} step={5} onChange={onRestAt} /><small>mm</small></span></label>
          </div>
        </>) : <p className="cansat-hint">{text.allDrawn}</p>}
        <button type="button" className="cansat-action" data-testid="cansat-balance-mark"
          onClick={() => onSetMarks(centreMarks([can.x + state.offX, can.bottom + state.heightMm, can.z + state.offZ], text.markName), text.marked)}>
          {marked ? text.update : text.mark}
        </button>
        <p className="cansat-hint">{text.note}</p>
      </>)}
      {marked ? <button type="button" className="cansat-link" onClick={() => onSetMarks([], text.unmarked)}>{text.unmark}</button> : null}
    </details>
  );
}
