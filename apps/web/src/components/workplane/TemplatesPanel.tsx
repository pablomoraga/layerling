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
import { CAR_DEFAULTS, carChecks, co2Car } from "@/lib/templates/co2Car";
import { DRAWER_DEFAULTS, DRAWER_LIMITS, drawerBox, drawerBoxes } from "@/lib/templates/drawerOrganizer";
import { buildGroupedShapeOffThread } from "@/lib/geometryWorker";
import { canonicalizeShape } from "@/lib/workplaneShapes";
import { DRONE_DEFAULTS, DRONE_MOTORS, droneBudget, droneFrame, type DroneMotor } from "@/lib/templates/droneFrame";
import { numberLocale } from "@/lib/i18n";
import { templatesText } from "@/lib/templates/templatesMessages";
import { useLanguage } from "@/lib/useLanguage";
import { sizesText } from "@/lib/ownUi/autoName";
import type { WorkplaneShape } from "@/types/layerling";
import "./cansat.css";

type Template = "cansat" | "box" | "drawer" | "bracket" | "drone" | "car";
const TEMPLATES: Template[] = ["cansat", "box", "drawer", "bracket", "drone", "car"];
const BOARD_CLEARANCE = 0.4;
const TRIANGLES = 500_000;
const settle = () => new Promise<void>((resolve) => window.setTimeout(resolve, 60));

export function TemplatesPanel({ shapes, defaultAxis, onClose, onAddShapes, onMakeLid, onDrill, onAutoName, startBoard }: {
  /** Propone el nombre del diseño si está vacío y sin título. */
  onAutoName?: (name: string) => void;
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
  const [drawer, setDrawer] = useState(DRAWER_DEFAULTS);
  const [drone, setDrone] = useState(DRONE_DEFAULTS);
  const [car, setCar] = useState(CAR_DEFAULTS);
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
    drawer: async () => {
      if (drawerBox(drawer).tooSmall) throw new Error(text.drawerSmall);
      const at = freeSpot({ width: drawer.widthMm, depth: drawer.depthMm }, latest.current, defaultAxis);
      const made: WorkplaneShape[] = [];
      for (const { body, cavity } of drawerBoxes(drawer, at, text.drawerName)) {
        const { group } = await buildGroupedShapeOffThread([body, cavity], TRIANGLES);
        if (!group) throw new Error(text.changed);
        made.push(canonicalizeShape({ ...group, name: body.name }));
      }
      // Todas a la vez: un solo paso en el historial.
      onAddShapes(made, text.drawer);
      return null;
    },
    drone: async () => {
      const size = droneFrame(drone, defaultAxis, text.drone);
      const around = size.span + size.pod;
      const parts = droneFrame(drone, freeSpot({ width: around, depth: around }, latest.current, defaultAxis), text.drone);
      onAddShapes([parts.body], text.drone);
      // Primero el hueco de la bandeja; después, brazos y motores.
      const tray = await drill(parts.body.id, parts.rest.slice(0, 1), text.drone);
      await drill(tray, parts.rest.slice(1), text.drone);
      return null;
    },
    car: async () => {
      const parts = await co2Car(car, freeSpot({ width: car.lengthMm, depth: 64 }, latest.current, defaultAxis), text.car);
      onAddShapes([parts.body], text.car);
      await drill(parts.body.id, parts.holes, text.car);
      return null;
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
    onAutoName?.({
      cansat: `CanSat ${sizesText(can.outerMm, can.heightMm)}`,
      box: `${text.box}: ${SBC_BOARDS[box.board].name}`,
      drawer: `${text.drawer} ${sizesText(drawer.widthMm, drawer.depthMm)}`,
      bracket: `${text.bracketName} ${sizesText(angle.widthMm, angle.depthMm, angle.heightMm)}`,
      drone: `${text.drone} ${sizesText(drone.propMm)}`,
      car: `${text.carName} ${sizesText(car.lengthMm)}`,
    }[template]);
    try {
      const problem = await makers[template]();
      setState(problem === null
        ? { busy: false, tone: "ok", message: text.done }
        : { busy: false, tone: "warn", message: text.noLid.replace("{reason}", () => problem) });
    } catch (error) {
      setState({ busy: false, tone: "bad", message: text.failed.replace("{reason}", () => (error instanceof Error ? error.message : String(error))) });
    }
  };

  const measure = (label: string, value: number, min: number, max: number, step: number, onChange: (value: number) => void, unit = "mm") => (
    <label className="cansat-field">
      <span>{label}</span>
      <span className="cansat-input"><DecimalInput value={value} min={min} max={max} step={step} onChange={onChange} /><small>{unit}</small></span>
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
    drawer: (<>
      {measure(text.drawerWidth, drawer.widthMm, DRAWER_LIMITS.side[0], DRAWER_LIMITS.side[1], 1, (widthMm) => setDrawer({ ...drawer, widthMm }))}
      {measure(text.drawerDepth, drawer.depthMm, DRAWER_LIMITS.side[0], DRAWER_LIMITS.side[1], 1, (depthMm) => setDrawer({ ...drawer, depthMm }))}
      {measure(text.drawerHeight, drawer.heightMm, DRAWER_LIMITS.height[0], DRAWER_LIMITS.height[1], 1, (heightMm) => setDrawer({ ...drawer, heightMm }))}
      {measure(text.across, drawer.across, 1, DRAWER_LIMITS.boxes, 1, (across) => setDrawer({ ...drawer, across: Math.round(across) }), text.drawerBoxes)}
      {measure(text.deep, drawer.deep, 1, DRAWER_LIMITS.boxes, 1, (deep) => setDrawer({ ...drawer, deep: Math.round(deep) }), text.drawerBoxes)}
      {measure(text.wall, drawer.wallMm, 1.2, 4, 0.2, (wallMm) => setDrawer({ ...drawer, wallMm }))}
    </>),
    drone: (<>
      {choice(text.motor, drone.motor, Object.keys(DRONE_MOTORS).map((id) => [id, `${id} (Ø ${DRONE_MOTORS[id as DroneMotor].diameter.toLocaleString(numberLocale())} mm)`]), (motor) => setDrone({ ...drone, motor: motor as DroneMotor, propMm: DRONE_MOTORS[motor as DroneMotor].prop }))}
      {measure(text.prop, drone.propMm, 25, 80, 1, (propMm) => setDrone({ ...drone, propMm }))}
      {measure(text.boardWidth, drone.boardWidthMm, 18, 60, 1, (boardWidthMm) => setDrone({ ...drone, boardWidthMm }))}
      {measure(text.boardDepth, drone.boardDepthMm, 18, 60, 1, (boardDepthMm) => setDrone({ ...drone, boardDepthMm }))}
      {measure(text.motorFit, drone.fitMm, -0.1, 0.5, 0.05, (fitMm) => setDrone({ ...drone, fitMm }))}
      {measure(text.rest, drone.restG, 5, 200, 1, (restG) => setDrone({ ...drone, restG }), "g")}
      {measure(text.thrust, drone.thrustG, 5, 100, 1, (thrustG) => setDrone({ ...drone, thrustG }), "g")}
    </>),
    car: (<>
      {measure(text.carLength, car.lengthMm, 170, 210, 1, (lengthMm) => setCar({ ...car, lengthMm }))}
      {measure(text.wheel, car.wheelMm, 28, 34, 0.5, (wheelMm) => setCar({ ...car, wheelMm }))}
      {measure(text.axle, car.axleMm, 3, 5, 0.1, (axleMm) => setCar({ ...car, axleMm }))}
      {measure(text.chamber, car.chamberMm, 45, 60, 1, (chamberMm) => setCar({ ...car, chamberMm }))}
    </>),
    bracket: (<>
      {measure(text.width, angle.widthMm, 25, 150, 1, (widthMm) => setAngle({ ...angle, widthMm }))}
      {measure(text.depth, angle.depthMm, 25, 150, 1, (depthMm) => setAngle({ ...angle, depthMm }))}
      {measure(text.height, angle.heightMm, 25, 150, 1, (heightMm) => setAngle({ ...angle, heightMm }))}
      {measure(text.thickness, angle.thicknessMm, 2, 8, 0.5, (thicknessMm) => setAngle({ ...angle, thicknessMm }))}
      {measure(text.screw, angle.screwMm, 2, 6, 0.5, (screwMm) => setAngle({ ...angle, screwMm }))}
    </>),
  };
  const names: Record<Template, [string, string]> = { cansat: [text.cansat, text.cansatHint], box: [text.box, text.boxHint], bracket: [text.bracket, text.bracketHint], drawer: [text.drawer, text.drawerHint], drone: [text.drone, text.droneHint], car: [text.car, text.carHint] };
  const write = (value: number) => value.toLocaleString(numberLocale(), { maximumFractionDigits: 1 });
  const bin = drawerBox(drawer);
  const budget = droneBudget(drone);
  const checks = Object.entries(carChecks(car)) as [keyof typeof text.carCheck, { ok: boolean; value: number }][];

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
          {template === "drawer" ? (<>
            <p className={`cansat-status ${bin.tooSmall ? "bad" : bin.tooLarge ? "warn" : "ok"}`} data-testid="drawer-size">{text.drawerSize.replace("{count}", String(drawer.across * drawer.deep)).replace("{width}", write(bin.width)).replace("{depth}", write(bin.depth)).replace("{height}", write(bin.height))} {bin.tooSmall ? text.drawerSmall : bin.tooLarge ? text.drawerLarge : ""}</p>
            <p className="cansat-hint">{text.drawerNote}</p>
          </>) : null}
          {template === "drone" ? (<>
            <p className={`cansat-status ${budget.tone}`} data-testid="drone-budget">{text.droneBudget.replace("{frame}", write(budget.frameG)).replace("{total}", write(budget.totalG)).replace("{ratio}", write(budget.ratio))} {budget.tone === "ok" ? text.droneOk : budget.tone === "warn" ? text.droneWarn : text.droneBad}</p>
            <p className="cansat-hint">{text.droneNote}</p>
            <p className="cansat-hint">{text.droneSafety}</p>
          </>) : null}
          {template === "car" ? (<>
            <ul className="template-checks" data-testid="car-checks">{checks.map(([id, check]) => <li key={id} className={check.ok ? "ok" : "bad"}>{check.ok ? "✓" : "✗"} {text.carCheck[id]}: {write(check.value)} mm</li>)}</ul>
            <p className="cansat-hint">{text.carNote}</p>
            <p className="cansat-hint">{text.carDesign}</p>
          </>) : null}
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
