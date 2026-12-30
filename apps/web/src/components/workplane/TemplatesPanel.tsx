"use client";

/** [mis-mejoras] Plantillas: un diseño entero a partir de cuatro o cinco medidas. */
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DecimalInput } from "@/components/workplane/CansatPanel";
import { MovableToolPanel } from "@/components/workplane/MovableToolPanel";
import { cansatText, type CansatMessageKey } from "@/lib/cansat/cansatMessages";
import {
  BAYONET_MAX_CAN_MM, CAN_DEFAULTS, CAN_MODELS, CLOSURES, CLOSURE_DEFAULTS, cansatCanBody, cansatCordHoles, cansatGuides,
  findCansatAxis, findCansatLid, lidOptionsFor, type CanModel, type Closure,
} from "@/lib/cansat/cansatParts";
import { CANSAT_RULES } from "@/lib/cansat/cansatRules";
import { sbcBoardShape } from "@/lib/editorSbcBoard";
import type { LidOptions } from "@/lib/lidTool";
import { ALL_BOARD_ORDER, SBC_BOARDS, type SbcBoardType } from "@/lib/sbcBoards";
import { BOARD_BOX_DEFAULTS, BRACKET_DEFAULTS, boardBox, boardBoxReach, bracket, freeSpot, placeBoard } from "@/lib/templates/designTemplates";
import { templatesText } from "@/lib/templates/templatesMessages";
import { useLanguage } from "@/lib/useLanguage";
import type { WorkplaneShape } from "@/types/layerling";
import "./cansat.css";

type Template = "cansat" | "box" | "bracket";
const TEMPLATES: Template[] = ["cansat", "box", "bracket"];
const BOARD_CLEARANCE = 0.4;
const TRIANGLES = 500_000;
const settle = () => new Promise<void>((resolve) => window.setTimeout(resolve, 60));

export function TemplatesPanel({ shapes, defaultAxis, onClose, onAddShapes, onMakeLid, onDrill, startBoard }: {
  /** Opens on the box, for this board. */
  startBoard?: SbcBoardType | null;
  shapes: readonly WorkplaneShape[];
  defaultAxis: { x: number; z: number };
  onClose: () => void;
  onAddShapes: (shapes: WorkplaneShape[], message: string) => void;
  onMakeLid: (end: "top" | "bottom", options: Partial<LidOptions>, bodyId?: string) => Promise<unknown>;
  /** Groups the shapes with the body and gives the new body's id; false when the design changed meanwhile. */
  onDrill: (bodyId: string, holes: WorkplaneShape[], message: string) => Promise<string | false>;
}) {
  const language = useLanguage();
  const text = templatesText(language);
  const [template, setTemplate] = useState<Template>(startBoard ? "box" : "cansat");
  const [can, setCan] = useState({ model: "plain" as CanModel, outerMm: CAN_DEFAULTS.outerMm, heightMm: CAN_DEFAULTS.heightMm, wallMm: CAN_DEFAULTS.wallMm, closure: "thread" as Closure });
  const [box, setBox] = useState(startBoard ? { ...BOARD_BOX_DEFAULTS, board: startBoard } : BOARD_BOX_DEFAULTS);
  const [boardInside, setBoardInside] = useState(false);
  const [angle, setAngle] = useState(BRACKET_DEFAULTS);
  const [state, setState] = useState<{ busy: boolean; tone: "ok" | "warn" | "bad"; message: string } | null>(null);
  const latest = useRef(shapes);
  useEffect(() => { latest.current = shapes; }, [shapes]);

  // The editor may finish a body off in the background (its exact edges) while the next step works on it; the step is
  // then refused, as for any change to the design. It is tried again on the finished body.
  const steady = async <T,>(step: () => Promise<T>, refused: (result: T) => boolean) => {
    for (let attempt = 1; ; attempt += 1) {
      await settle();
      const before = latest.current;
      const result = await step();
      await settle();
      if (!refused(result) || latest.current === before || attempt === 4) return result;
      await new Promise<void>((resolve) => window.setTimeout(resolve, 400));
    }
  };
  const lid = async (options: Partial<LidOptions>, bodyId?: string) => {
    const result = await steady(async () => await onMakeLid("top", options, bodyId) as { ok?: boolean; message?: string } | undefined, (made) => made?.ok === false);
    return result?.ok === false ? result.message ?? "" : null;
  };
  const drill = async (bodyId: string, added: WorkplaneShape[], message: string) => {
    const id = await steady(() => onDrill(bodyId, added, message), (made) => made === false);
    if (!id) throw new Error(text.changed);
    return id;
  };

  const makers: Record<Template, () => Promise<string | null>> = {
    cansat: async () => {
      const guide = findCansatAxis(latest.current);
      const axis = guide ?? { ...defaultAxis, elevation: 0 };
      const outerMm = can.closure === "bayonet" ? Math.min(can.outerMm, BAYONET_MAX_CAN_MM) : can.outerMm;
      const body = cansatCanBody(axis, { ...CAN_DEFAULTS, model: can.model, outerMm, heightMm: can.heightMm, wallMm: can.wallMm }, cansatText(language, "body.name"));
      const guides = guide ? [] : cansatGuides(axis, { can: cansatText(language, "can.guideName"), zone: cansatText(language, "can.zoneName") });
      onAddShapes([...guides, body], text.cansat);
      const problem = await lid(lidOptionsFor({ ...CLOSURE_DEFAULTS, closure: can.closure }));
      if (problem !== null) return problem;
      const made = findCansatLid(latest.current);
      if (made) await drill(made.id, cansatCordHoles(made, cansatText(language, "cord.name")), cansatText(language, "cord.done"));
      return null;
    },
    box: async () => {
      const name = `${text.box}: ${SBC_BOARDS[box.board].name}`;
      const plate = SBC_BOARDS[box.board];
      const around = 2 * (box.gapMm + box.wallMm);
      const at = freeSpot({ width: plate.width + around, depth: plate.depth + around }, latest.current, defaultAxis);
      const parts = boardBox(box, at, name);
      const reach = boardBoxReach(box);
      const board = await sbcBoardShape({ board: box.board, clearance: BOARD_CLEARANCE, reach }, TRIANGLES);
      const cutter = { ...placeBoard(board, box, BOARD_CLEARANCE, reach, { ...at, elevation: parts.boardAt }), hole: true };
      onAddShapes([parts.body], name);
      const hollow = await drill(parts.body.id, [parts.cavity], name);
      const whole = await drill(hollow, [...parts.inside, cutter], name);
      const problem = await lid({ type: "plug", centreOnPlate: false }, whole);
      if (boardInside) {
        const real = await sbcBoardShape({ board: box.board, clearance: 0, reach: 0 }, TRIANGLES);
        onAddShapes([placeBoard(real, box, 0, 0, { ...at, elevation: parts.boardAt })], SBC_BOARDS[box.board].name);
      }
      return problem;
    },
    bracket: async () => {
      const parts = bracket(angle, freeSpot({ width: angle.widthMm, depth: angle.depthMm }, latest.current, defaultAxis), text.bracket);
      onAddShapes([parts.base], text.bracket);
      await drill(parts.base.id, parts.rest, text.bracket);
      return null;
    },
  };

  const holdsCan = (shape: WorkplaneShape): boolean => shape.cansatRole === "can" || Boolean(shape.groupedShapes?.some(holdsCan));
  const create = async () => {
    if (template === "cansat" && shapes.some(holdsCan)) {
      setState({ busy: false, tone: "warn", message: text.exists });
      return;
    }
    setState({ busy: true, tone: "ok", message: text.working });
    try {
      const problem = await makers[template]();
      setState(problem === null
        ? { busy: false, tone: "ok", message: text.done }
        : { busy: false, tone: "warn", message: text.noLid.replace("{reason}", () => problem) });
    } catch (error) {
      setState({ busy: false, tone: "bad", message: text.failed.replace("{reason}", () => (error instanceof Error ? error.message : String(error))) });
    }
  };

  const measure = (label: string, value: number, min: number, max: number, step: number, onChange: (value: number) => void) => (
    <label className="cansat-field">
      <span>{label}</span>
      <span className="cansat-input"><DecimalInput value={value} min={min} max={max} step={step} onChange={onChange} /><small>mm</small></span>
    </label>
  );
  const choice = (label: string, value: string, options: [string, string][], onChange: (value: string) => void) => (
    <label className="cansat-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.currentTarget.value)}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
  const fields: Record<Template, ReactNode> = {
    cansat: (<>
      {choice(text.model, can.model, CAN_MODELS.map((id) => [id, cansatText(language, `body.model.${id}` as CansatMessageKey)]), (model) => setCan({ ...can, model: model as CanModel }))}
      {choice(text.closure, can.closure, CLOSURES.map((id) => [id, cansatText(language, `lid.closure.${id}` as CansatMessageKey)]), (closure) => setCan({ ...can, closure: closure as Closure }))}
      {measure(text.diameter, can.outerMm, 40, CANSAT_RULES.diameterMm, 0.5, (outerMm) => setCan({ ...can, outerMm }))}
      {measure(text.height, can.heightMm, 40, CANSAT_RULES.heightMm, 1, (heightMm) => setCan({ ...can, heightMm }))}
      {measure(text.wall, can.wallMm, 1.2, 4, 0.2, (wallMm) => setCan({ ...can, wallMm }))}
    </>),
    box: (<>
      {choice(text.board, box.board, ALL_BOARD_ORDER.map((id) => [id, SBC_BOARDS[id].name]), (board) => setBox({ ...box, board: board as SbcBoardType }))}
      {measure(text.wall, box.wallMm, 1.2, 4, 0.2, (wallMm) => setBox({ ...box, wallMm }))}
      {measure(text.gap, box.gapMm, 0.3, 5, 0.1, (gapMm) => setBox({ ...box, gapMm }))}
      {measure(text.headroom, box.headroomMm, 8, 80, 1, (headroomMm) => setBox({ ...box, headroomMm }))}
    </>),
    bracket: (<>
      {measure(text.width, angle.widthMm, 25, 150, 1, (widthMm) => setAngle({ ...angle, widthMm }))}
      {measure(text.depth, angle.depthMm, 25, 150, 1, (depthMm) => setAngle({ ...angle, depthMm }))}
      {measure(text.height, angle.heightMm, 25, 150, 1, (heightMm) => setAngle({ ...angle, heightMm }))}
      {measure(text.thickness, angle.thicknessMm, 2, 8, 0.5, (thicknessMm) => setAngle({ ...angle, thicknessMm }))}
      {measure(text.screw, angle.screwMm, 2, 6, 0.5, (screwMm) => setAngle({ ...angle, screwMm }))}
    </>),
  };
  const names: Record<Template, [string, string]> = { cansat: [text.cansat, text.cansatHint], box: [text.box, text.boxHint], bracket: [text.bracket, text.bracketHint] };

  return (
    <MovableToolPanel className="top-action-panel cansat-panel" ariaLabel={text.title}>
      {(handleProps) => (<>
        <header className="movable" {...handleProps}>
          <div className="top-action-heading"><strong>{text.title}</strong></div>
          <div className="panel-header-actions">
            <button type="button" aria-label={text.close} title={text.close} onClick={onClose}><X size={18} /></button>
          </div>
        </header>
        <div className="top-action-body cansat-body" data-testid="templates-panel">
          <p className="cansat-intro">{text.intro}</p>
          <div className="template-choices">
            {TEMPLATES.map((id) => (
              <button key={id} type="button" aria-pressed={template === id} disabled={state?.busy} onClick={() => { setTemplate(id); setState(null); }} data-testid={`template-${id}`}>
                <strong>{names[id][0]}</strong><small>{names[id][1]}</small>
              </button>
            ))}
          </div>
          <div className="cansat-grid">{fields[template]}</div>
          {template === "cansat" && can.closure === "bayonet" && can.outerMm > BAYONET_MAX_CAN_MM ? <p className="cansat-hint">{text.bayonet.replace("{max}", String(BAYONET_MAX_CAN_MM))}</p> : null}
          {template === "box" ? (<>
            <label className="cansat-check"><input type="checkbox" checked={boardInside} onChange={(event) => setBoardInside(event.currentTarget.checked)} data-testid="template-board-inside" /><span>{text.boardInside}</span></label>
            <p className="cansat-hint">{text.measure}</p>
          </>) : null}
          <button type="button" className="cansat-action primary" disabled={state?.busy} onClick={() => void create()} data-testid="template-create">{text.create}</button>
          {state ? <p className={`cansat-status ${state.tone}`} role="status" data-testid="template-state">{state.message}</p> : null}
        </div>
      </>)}
    </MovableToolPanel>
  );
}
