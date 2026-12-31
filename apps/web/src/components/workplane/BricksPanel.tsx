"use client";

/** [mis-mejoras] Apartado Bricks: piezas de construcción a partir de cuántas unidades miden. */
import { X } from "lucide-react";
import { useState } from "react";
import { DecimalInput } from "@/components/workplane/CansatPanel";
import { MovableToolPanel } from "@/components/workplane/MovableToolPanel";
import {
  BRICK_KINDS, BRICK_OPTION_DEFAULTS, BRICK_SYSTEMS, PERFORATED, PERFORATED_DEFAULTS, PERFORATED_KINDS, brickHeightChosen, brickPart, perforatedPart,
  type BrickKind, type BrickSystem, type PerforatedKind,
} from "@/lib/bricks/bricksParts";
import { bricksText } from "@/lib/bricks/bricksMessages";
import { freeSpot } from "@/lib/templates/designTemplates";
import { useLanguage } from "@/lib/useLanguage";
import type { WorkplaneShape } from "@/types/layerling";
import "./cansat.css";

export function BricksPanel({ shapes, defaultAxis, onClose, onAddShapes, onDrill, onAutoName }: {
  /** Propone el nombre del diseño si está vacío y sin título. */
  onAutoName?: (name: string) => void;
  shapes: readonly WorkplaneShape[];
  defaultAxis: { x: number; z: number };
  onClose: () => void;
  onAddShapes: (shapes: WorkplaneShape[], message: string) => void;
  onDrill: (bodyId: string, holes: WorkplaneShape[], message: string) => Promise<string | false>;
}) {
  const text = bricksText(useLanguage());
  const [system, setSystem] = useState<BrickSystem>("brick");
  const [brick, setBrick] = useState(BRICK_OPTION_DEFAULTS);
  const [part, setPart] = useState(PERFORATED_DEFAULTS);
  const [state, setState] = useState<{ busy: boolean; tone: "ok" | "bad"; message: string } | null>(null);

  const create = async () => {
    setState({ busy: true, tone: "ok", message: text.working });
    try {
      if (system === "brick") {
        const name = `${text.kind[brick.kind]} ${brick.length} × ${brick.width}`;
        onAutoName?.(name);
        const made = brickPart(brick, defaultAxis, name);
        onAddShapes([{ ...made, ...freeSpot(made, shapes, defaultAxis) }], name);
      } else {
        const name = `${text.perforated[part.kind]} ${part.length}${part.kind === "plate" ? ` × ${part.width}` : ""}`;
        onAutoName?.(name);
        const { pitch } = PERFORATED[system];
        const at = freeSpot({ width: part.length * pitch, depth: (part.kind === "plate" ? part.width : 2) * pitch }, shapes, defaultAxis);
        const { body, rest } = perforatedPart(system, part, at, name);
        onAddShapes([body], name);
        // El editor puede terminar el cuerpo mientras se perfora: se intenta otra vez.
        let done: string | false = false;
        for (let attempt = 0; attempt < 4 && !done; attempt += 1) {
          await new Promise<void>((resolve) => window.setTimeout(resolve, 60 + attempt * 400));
          done = await onDrill(body.id, rest, name);
        }
        if (!done) throw new Error();
      }
      setState({ busy: false, tone: "ok", message: text.done });
    } catch {
      setState({ busy: false, tone: "bad", message: text.failed });
    }
  };
  const number = (label: string, unit: string, value: number, min: number, max: number, step: number, onChange: (value: number) => void) => (
    <label className="cansat-field">
      <span>{label}</span>
      <span className="cansat-input"><DecimalInput value={value} min={min} max={max} step={step} onChange={(next) => onChange(step === 1 ? Math.round(next) : next)} /><small>{unit}</small></span>
    </label>
  );
  const pick = <T extends string>(value: T, options: readonly T[], names: Record<T, string>, onChange: (value: T) => void) => (
    <label className="cansat-field">
      <span>{text.part}</span>
      <select value={value} onChange={(event) => onChange(event.currentTarget.value as T)} data-testid="bricks-part">
        {options.map((id) => <option key={id} value={id}>{names[id]}</option>)}
      </select>
    </label>
  );
  const chooseSystem = (next: BrickSystem) => {
    setSystem(next);
    setState(null);
    if (next !== "brick") setPart((current) => ({ ...current, thicknessMm: PERFORATED[next].plate }));
  };

  return (
    <MovableToolPanel className="top-action-panel cansat-panel" ariaLabel={text.title}>
      {(handleProps) => (<>
        <header className="movable" {...handleProps}>
          <div className="top-action-heading"><strong>{text.title}</strong></div>
          <div className="panel-header-actions">
            <button type="button" aria-label={text.close} title={text.close} onClick={onClose}><X size={18} /></button>
          </div>
        </header>
        <div className="top-action-body cansat-body" data-testid="bricks-panel">
          <p className="cansat-intro">{text.intro}</p>
          <div className="template-choices">
            {BRICK_SYSTEMS.map((id) => (
              <button key={id} type="button" aria-pressed={system === id} disabled={state?.busy} onClick={() => chooseSystem(id)} data-testid={`bricks-${id}`}>
                <strong>{text[id]}</strong><small>{text[`${id}Hint`]}</small>
              </button>
            ))}
          </div>
          {system === "brick" ? (
            <div className="cansat-grid">
              {pick<BrickKind>(brick.kind, BRICK_KINDS, text.kind, (kind) => setBrick({ ...brick, kind }))}
              {number(text.length, text.studs, brick.length, 1, 32, 1, (length) => setBrick({ ...brick, length }))}
              {brick.kind === "beam" ? null : number(text.width, text.studs, brick.width, 1, 32, 1, (width) => setBrick({ ...brick, width }))}
              {brickHeightChosen(brick.kind) ? number(text.height, text.plates, brick.plates, 1, 30, 1, (plates) => setBrick({ ...brick, plates })) : null}
              {number(text.play, "mm", brick.play, -0.3, 0.5, 0.05, (play) => setBrick({ ...brick, play }))}
            </div>
          ) : (
            <div className="cansat-grid">
              {pick<PerforatedKind>(part.kind, PERFORATED_KINDS, text.perforated, (kind) => setPart({ ...part, kind }))}
              {number(text.length, text.holes, part.length, 1, 20, 1, (length) => setPart({ ...part, length }))}
              {part.kind === "plate" ? number(text.width, text.holes, part.width, 1, 12, 1, (width) => setPart({ ...part, width })) : null}
              {system === "su" && part.kind === "beam" ? null : number(text.thickness, "mm", part.thicknessMm, 1.5, 8, 0.5, (thicknessMm) => setPart({ ...part, thicknessMm }))}
              {number(text.play, "mm", part.playMm, -0.3, 0.5, 0.05, (playMm) => setPart({ ...part, playMm }))}
            </div>
          )}
          <p className="cansat-hint">{text.playHint}</p>
          <button type="button" className="cansat-action primary" disabled={state?.busy} onClick={() => void create()} data-testid="bricks-create">{text.create}</button>
          {state ? <p className={`cansat-status ${state.tone}`} role="status" data-testid="bricks-state">{state.message}</p> : null}
          <p className="cansat-hint">{text.legal}</p>
        </div>
      </>)}
    </MovableToolPanel>
  );
}
