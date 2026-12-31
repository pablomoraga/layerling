"use client";

/**
 * [mis-mejoras] Panel CanSat: volumen de la lata, comprobación de las bases,
 * piezas paramétricas y calculadora de paracaídas. Se abre con la pestaña
 * «CanSat» y convive con el editor 3D, que sigue activo detrás.
 */
import { X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { closureHelp, modelHelp, type ClosureHelpId } from "@/components/workplane/cansatHelp";
import { HelpChoice, type HelpEntry } from "@/components/workplane/HoverHelp";
import { lidDefaults } from "@/lib/lidTool";
import { readPrinterPlay } from "@/lib/printerPlay";
import { BalanceSection } from "@/components/workplane/BalanceSection";
import { FlightReview } from "@/components/workplane/FlightReview";
import { MovableToolPanel } from "@/components/workplane/MovableToolPanel";
import { boundsForCuboids, meshAabb } from "@/lib/editorMeshCore";
import { visibleExportShapes } from "@/lib/editorBooleans";
import { electronicsText } from "@/lib/electronics/electronicsMessages";
import { electronicsMass, hasOwnMass } from "@/lib/electronics/keyestudioBoards";
import { exportSolidVolumeOffThread } from "@/lib/geometryWorker";
import { PRINT_MATERIALS, PRINT_MATERIAL_DENSITY, printEstimateWithInfill, type PrintMaterial } from "@/lib/printEstimate";
import { numberLocale } from "@/lib/i18n";
import { useLanguage } from "@/lib/useLanguage";
import type { Load } from "@/lib/cansat/balance";
import { cansatText, type CansatMessageKey } from "@/lib/cansat/cansatMessages";
import {
  CANSAT_BATTERIES,
  CANSAT_RULES,
  PARACHUTE_SHAPES,
  cansatMass,
  checkEnvelope,
  openingShockN,
  parachuteSize,
  type CansatBatteryId,
  type ParachuteShapeId,
} from "@/lib/cansat/cansatRules";
import {
  CAN_DEFAULTS,
  CAN_MODELS,
  CLOSURES,
  CLOSURE_DEFAULTS,
  PERFORATIONS,
  cansatCanBody,
  findCansatCan,
  BAYONET_MAX_CAN_MM,
  bayonetCapDiameter,
  lidOptionsFor,
  type CanOptions,
  type ClosureOptions,
  cansatBatteryHolder,
  cansatGuides,
  cansatHousing,
  cansatCordHoles,
  closureTestTube,
  findCansatLid,
  isLooseLid,
  cansatTray,
  findCansatAxis,
  housingInnerDiameter,
  radialExtent,
  type CansatAxis,
  type HousingOptions,
} from "@/lib/cansat/cansatParts";
import type { LidOptions } from "@/lib/lidTool";
import type { WorkplaneShape } from "@/types/layerling";
import "./cansat.css";

const STORAGE_KEY = "layerling.cansat";

type Settings = {
  material: PrintMaterial;
  infill: number;
  electronicsG: number;
  parachuteG: number;
  housing: HousingOptions;
  trayAt: number;
  battery: CansatBatteryId;
  batteryCount: number;
  speed: number;
  chuteShape: ParachuteShapeId;
  altitude: number;
  /** The height of the electronics that are not drawn, for the centre of gravity. */
  restAt: number;
  chuteMass: number | null;
  can: CanOptions;
  topLid: ClosureOptions;
  bottomLid: ClosureOptions & { integrated: boolean };
};

const DEFAULTS: Settings = {
  material: "pla",
  infill: 15,
  electronicsG: 120,
  parachuteG: 25,
  housing: { outerMm: 64, wallMm: 2, heightMm: 100 },
  trayAt: 40,
  battery: "aa",
  batteryCount: 2,
  speed: 10,
  chuteShape: "flat",
  altitude: CANSAT_RULES.releaseAltitudeM,
  restAt: 30,
  chuteMass: null,
  can: CAN_DEFAULTS,
  topLid: CLOSURE_DEFAULTS,
  bottomLid: { ...CLOSURE_DEFAULTS, integrated: true },
};

function loadSettings(): Settings {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      ...DEFAULTS,
      ...parsed,
      housing: { ...DEFAULTS.housing, ...(parsed.housing ?? {}) },
      can: { ...DEFAULTS.can, ...(parsed.can ?? {}) },
      topLid: { ...DEFAULTS.topLid, ...(parsed.topLid ?? {}) },
      bottomLid: { ...DEFAULTS.bottomLid, ...(parsed.bottomLid ?? {}) },
    };
  } catch {
    return DEFAULTS;
  }
}

export const fmt = (value: number, digits = 0) =>
  Number.isFinite(value) ? value.toLocaleString(numberLocale(), { maximumFractionDigits: digits, minimumFractionDigits: digits }) : "–";

/**
 * A text field for a number: takes a comma or a point as the decimal mark, whatever the browser's
 * language (layerling keeps number inputs out of measure fields, #210). Arrow keys step it.
 */
export function DecimalInput({ value, min, max, step, onChange }: { value: number; min: number; max?: number; step: number; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (Number.isFinite(value) ? String(Math.round(value * 1000) / 1000).replace(".", ",") : "");
  const clamp = (next: number) => Math.min(max ?? Infinity, Math.max(min, next));
  return (
    <input
      type="text"
      inputMode="decimal"
      value={shown}
      onChange={(event) => {
        const text = event.currentTarget.value;
        setDraft(text);
        const next = Number(text.trim().replace(",", "."));
        if (text.trim() !== "" && Number.isFinite(next)) onChange(clamp(next));
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        event.preventDefault();
        setDraft(null);
        onChange(clamp(Math.round(((value || 0) + (event.key === "ArrowUp" ? step : -step)) * 1000) / 1000));
      }}
    />
  );
}

type Volume = { state: "idle" | "busy" | "failed" } | { state: "done"; grams: number; bodies: Load[] };

export function CansatPanel({
  shapes,
  defaultAxis,
  onClose,
  onAddShapes,
  onReplaceShape,
  onMakeLid,
  onDrill,
  onSetMarks,
  projectId,
  hints = true,
}: {
  /** Hover hints are on in the settings. */
  hints?: boolean;
  /** Puts these guide marks in place of the ones there, as one undo step. */
  onSetMarks: (marks: WorkplaneShape[], message: string) => void;
  projectId: string | null | undefined;
  shapes: readonly WorkplaneShape[];
  /** Where the can goes when there is none yet (the active build plate's spot for new shapes). */
  defaultAxis: { x: number; z: number };
  onClose: () => void;
  /** Solo lo usan Plantillas y Bricks, que se abren en el mismo sitio. */
  onAutoName?: (name: string) => void;
  /** Adds the shapes as one undo step, selected, with a status message. */
  onAddShapes: (shapes: WorkplaneShape[], message: string) => void;
  /** Puts `shape` in place of the shape with its id, as one undo step. */
  onReplaceShape: (shape: WorkplaneShape, message: string) => void;
  /** Runs layerling's lid tool on the can, at its top or (turned over) its bottom. */
  /** The lid tool on the can, or on the body `bodyId` (its top). */
  onMakeLid: (end: "top" | "bottom", options: Partial<LidOptions>, bodyId?: string) => Promise<{ ok: boolean; message?: string } | unknown>;
  /** Cuts `holes` into the body and leaves one body, in one undo step. */
  onDrill: (bodyId: string, holes: WorkplaneShape[], message: string) => Promise<string | false>;
}) {
  const language = useLanguage();
  const tx = (key: CansatMessageKey, values?: Record<string, string | number>) => cansatText(language, key, values);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const update = (patch: Partial<Settings>) => setSettings((current) => ({ ...current, ...patch }));
  const updateHousing = (patch: Partial<HousingOptions>) => setSettings((current) => ({ ...current, housing: { ...current.housing, ...patch } }));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Sin almacenamiento, los ajustes valen para esta visita.
    }
  }, [settings]);

  const guideAxis = useMemo(() => findCansatAxis(shapes), [shapes]);
  const axis: CansatAxis = guideAxis ?? { x: defaultAxis.x, z: defaultAxis.z, elevation: 0 };
  const bodies = useMemo(() => visibleExportShapes(shapes).visible, [shapes]);

  const boards = useMemo(() => electronicsMass(shapes), [shapes]);

  /* ----- dimensiones ----- */
  const envelope = useMemo(() => {
    // A lid lies beside the can, ready to print: it is part of the CanSat's mass, not of its size as it stands.
    const loose = new Set(shapes.flatMap((shape) => shape.lidFor?.parts ?? []));
    const assembled = bodies.filter((shape) => !isLooseLid(shape) && !loose.has(shape.id));
    if (!assembled.length) return null;
    const boxes = assembled.map(meshAabb);
    const box = boundsForCuboids(boxes);
    const ax = guideAxis ? guideAxis.x : (box.minX + box.maxX) / 2;
    const az = guideAxis ? guideAxis.z : (box.minZ + box.maxZ) / 2;
    const base = guideAxis ? guideAxis.elevation : box.minY;
    const radial = Math.max(...assembled.map((shape, index) => radialExtent(shape, boxes[index], ax, az)));
    return checkEnvelope(box, ax, az, base, radial);
  }, [bodies, guideAxis]);

  /* ----- masa (en el hilo de geometría, sin bloquear el editor) ----- */
  const [volume, setVolume] = useState<Volume>({ state: "idle" });
  useEffect(() => {
    if (!bodies.length) {
      setVolume({ state: "idle" });
      return;
    }
    let cancelled = false;
    setVolume({ state: "busy" });
    const timer = window.setTimeout(() => {
      // Electronic boards are weighed on their own, not as printed plastic.
      const printed = shapes.filter((shape) => !hasOwnMass(shape));
      if (!visibleExportShapes(printed).visible.length) {
        setVolume({ state: "done", grams: 0, bodies: [] });
        return;
      }
      exportSolidVolumeOffThread(printed)
        .then((result) => {
          if (cancelled) return;
          const estimate = printEstimateWithInfill(
            result.volumeMm3,
            { sideMm2: result.sideMm2, flatMm2: result.flatMm2 },
            settings.material,
            settings.infill,
            undefined,
            result.parts,
          );
          const bodies = result.parts.flatMap((part): Load[] => (part.centre ? [{
            grams: printEstimateWithInfill(part.volumeMm3, part, settings.material, settings.infill).printed.grams,
            at: part.centre,
          }] : []));
          setVolume({ state: "done", grams: estimate.printed.grams, bodies });
        })
        .catch(() => {
          if (!cancelled) setVolume({ state: "failed" });
        });
    }, 500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [bodies, shapes, settings.material, settings.infill]);

  const printedG = volume.state === "done" ? volume.grams : 0;
  const mass = cansatMass(printedG, settings.electronicsG, settings.parachuteG);

  /* ----- paracaídas ----- */
  const chuteMass = settings.chuteMass ?? Math.max(CANSAT_RULES.minMassG, Math.min(CANSAT_RULES.maxMassG, mass.totalG || CANSAT_RULES.minMassG));
  const cd = PARACHUTE_SHAPES.find((shape) => shape.id === settings.chuteShape)?.cd ?? 0.8;
  const chute = parachuteSize(chuteMass, settings.speed, cd, settings.altitude);

  /* ----- lata y tapas ----- */
  const updateCan = (patch: Partial<CanOptions>) => setSettings((current) => ({ ...current, can: { ...current.can, ...patch } }));
  const updateTop = (patch: Partial<ClosureOptions>) => setSettings((current) => ({ ...current, topLid: { ...current.topLid, ...patch } }));
  const updateBottom = (patch: Partial<Settings["bottomLid"]>) => setSettings((current) => ({ ...current, bottomLid: { ...current.bottomLid, ...patch } }));
  const can = findCansatCan(shapes);
  const canGrouped = !can && shapes.some(function holds(shape): boolean { return shape.cansatRole === "can" || Boolean(shape.groupedShapes?.some(holds)); });
  const [lidState, setLidState] = useState<{ busy: boolean; message: string; ok: boolean } | null>(null);
  const canOptions: CanOptions = { ...settings.can, openBottom: !settings.bottomLid.integrated };
  const createOrUpdateCan = (options: CanOptions = canOptions) => {
    if (can) {
      const fresh = cansatCanBody({ x: can.x, z: can.z, elevation: can.elevation ?? 0 }, options, can.name);
      onReplaceShape({ ...fresh, id: can.id, color: can.color }, tx("body.updated"));
    } else {
      onAddShapes([cansatCanBody(axis, options, tx("body.name"))], tx("body.created"));
    }
  };
  const makeLid = async (end: "top" | "bottom") => {
    if (!can && !canGrouped) {
      setLidState({ busy: false, ok: false, message: tx("lid.needsCan") });
      return;
    }
    setLidState({ busy: true, ok: true, message: tx("lid.working") });
    try {
      const result = await onMakeLid(end, lidOptionsFor(end === "top" ? settings.topLid : settings.bottomLid)) as { ok?: boolean; message?: string } | undefined;
      const failed = result && result.ok === false;
      setLidState({ busy: false, ok: !failed, message: failed ? tx("lid.failed", { reason: result?.message ?? "" }) : tx("lid.done") });
    } catch (error) {
      setLidState({ busy: false, ok: false, message: tx("lid.failed", { reason: error instanceof Error ? error.message : String(error) }) });
    }
  };
  const makeTest = async (closure: ClosureOptions) => {
    const name = tx("test.name");
    const middle = can ?? axis;
    // In front of the can; every further test one row further, so none lands in another.
    const row = 1 + shapes.filter((shape) => shape.name === name).length;
    const tube = closureTestTube({ x: middle.x, z: middle.z + 80 * row, elevation: middle.elevation ?? 0 }, settings.can, closure, name);
    setLidState({ busy: true, ok: true, message: tx("lid.working") });
    try {
      onAddShapes([tube], tx("lid.working"));
      const result = await onMakeLid("top", lidOptionsFor(closure), tube.id) as { ok?: boolean; message?: string } | undefined;
      const failed = result?.ok === false;
      setLidState({ busy: false, ok: !failed, message: failed ? tx("lid.failed", { reason: result?.message ?? "" }) : tx("test.done") });
    } catch (error) {
      setLidState({ busy: false, ok: false, message: tx("lid.failed", { reason: error instanceof Error ? error.message : String(error) }) });
    }
  };
  const makeCordHoles = async () => {
    const lid = findCansatLid(shapes);
    if (!lid) {
      setLidState({ busy: false, ok: false, message: tx("cord.needsLid") });
      return;
    }
    setLidState({ busy: true, ok: true, message: tx("lid.working") });
    try {
      const made = await onDrill(lid.id, cansatCordHoles(lid, tx("cord.name")), tx("cord.done"));
      setLidState({ busy: false, ok: Boolean(made), message: made ? tx("cord.done") : tx("lid.failed", { reason: "" }) });
    } catch (error) {
      setLidState({ busy: false, ok: false, message: tx("lid.failed", { reason: error instanceof Error ? error.message : String(error) }) });
    }
  };
  const lidStart = useMemo(() => lidDefaults(readPrinterPlay()), []);
  const closureEntries = (value: ClosureOptions, choose: (closure: ClosureOptions["closure"]) => void) =>
    Object.fromEntries((["integrated", ...CLOSURES] as const).map((id) => [id, closureHelp(language, id, {
      gapMm: lidStart.gap, axialGapMm: lidStart.bayonetAxialGap, bumpMm: lidStart.clickBumpHeight,
      pitchMm: value.threadPitch, turns: value.threadTurns, screw: value.screwSize, bayonetMaxMm: BAYONET_MAX_CAN_MM,
    }, fmt, { disabled: Boolean(lidState?.busy), run: () => { if (id === "integrated") return; choose(id); void makeTest({ ...value, closure: id }); } })])) as Record<ClosureHelpId, HelpEntry>;
  const modelEntries = Object.fromEntries(CAN_MODELS.map((id) => [id, modelHelp(language, id, canGrouped ? undefined : { disabled: false, run: () => { updateCan({ model: id }); createOrUpdateCan({ ...canOptions, model: id }); } })])) as Record<CanOptions["model"], HelpEntry>;
  const testButton = (closure: ClosureOptions, testId: string) => (
    <button type="button" className="cansat-action" disabled={lidState?.busy} onClick={() => void makeTest(closure)} data-testid={testId}>
      {tx("test.make")}
    </button>
  );
  const closureFields = (value: ClosureOptions, change: (patch: Partial<ClosureOptions>) => void) => (
    <>
      {value.closure === "thread" ? (
        <div className="cansat-grid">
          {numberField(tx("lid.pitch"), value.threadPitch, (threadPitch) => change({ threadPitch }), "mm", 0.5, 8, 0.5)}
          {numberField(tx("lid.turns"), value.threadTurns, (threadTurns) => change({ threadTurns }), "", 0.5, 6, 0.5)}
        </div>
      ) : null}
      {value.closure === "bayonet" && bayonetCapDiameter(can?.width ?? settings.can.outerMm) > CANSAT_RULES.diameterMm ? (
        <p className="cansat-hint" data-testid="cansat-bayonet-warning">
          {tx("lid.bayonetTooWide", { width: bayonetCapDiameter(can?.width ?? settings.can.outerMm).toFixed(1), max: String(BAYONET_MAX_CAN_MM) })}
        </p>
      ) : null}
      {value.closure === "screws" ? (
        <div className="cansat-grid">
          <label className="cansat-field">
            <span>{tx("lid.screwSize")}</span>
            <select value={value.screwSize} onChange={(event) => change({ screwSize: event.currentTarget.value as ClosureOptions["screwSize"] })}>
              {(["M2", "M2.5", "M3"] as const).map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
          <label className="cansat-field">
            <span>{tx("lid.fastener")}</span>
            <select value={value.screwFastener} onChange={(event) => change({ screwFastener: event.currentTarget.value as ClosureOptions["screwFastener"] })}>
              {(["insert", "selfTapping"] as const).map((kind) => <option key={kind} value={kind}>{tx(`lid.fastener.${kind}` as CansatMessageKey)}</option>)}
            </select>
          </label>
        </div>
      ) : null}
    </>
  );

  /* ----- piezas ----- */
  const holderPreview = cansatBatteryHolder(axis, settings.battery, settings.batteryCount, { holder: "", hole: "" });
  const holderTooWide = holderPreview.widthMm > housingInnerDiameter(settings.housing);

  const addGuides = () => {
    onAddShapes(cansatGuides(axis, { can: tx("can.guideName"), zone: tx("can.zoneName") }), tx("can.added"));
  };
  const addHousing = () => {
    onAddShapes(
      cansatHousing(axis, settings.housing, { body: tx("parts.housingName"), base: tx("parts.baseName"), lid: tx("parts.lidName") }),
      tx("parts.added", { name: tx("parts.housing") }),
    );
  };
  const addTray = () => {
    onAddShapes(
      cansatTray(axis, settings.housing, settings.trayAt, { tray: tx("parts.trayName"), hole: tx("parts.trayHole") }),
      `${tx("parts.added", { name: tx("parts.trayName") })} ${tx("parts.groupHint")}`,
    );
  };
  const addBatteryHolder = () => {
    const { shapes: holder } = cansatBatteryHolder(axis, settings.battery, settings.batteryCount, { holder: tx("parts.batteryName"), hole: tx("parts.batteryHole") });
    onAddShapes(holder, `${tx("parts.added", { name: tx("parts.batteryName") })} ${tx("parts.groupHint")}`);
  };

  const numberField = (label: string, value: number, onChange: (value: number) => void, unit: string, min = 0, max?: number, step = 1) => (
    <label className="cansat-field">
      <span>{label}</span>
      <span className="cansat-input">
        <DecimalInput value={value} min={min} max={max} step={step} onChange={onChange} />
        <small>{unit}</small>
      </span>
    </label>
  );

  const status = (ok: boolean, text: string, warn = false) => (
    <p className={`cansat-status ${ok ? "ok" : warn ? "warn" : "bad"}`}>{text}</p>
  );

  return (
    <MovableToolPanel className="top-action-panel cansat-panel" ariaLabel={tx("title")}>
      {(handleProps) => (<>
        <header className="movable" {...handleProps}>
          <div className="top-action-heading">
            <strong>{tx("title")}</strong>
          </div>
          <div className="panel-header-actions">
            <button type="button" aria-label={tx("close")} title={tx("close")} onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </header>
        <div className="top-action-body cansat-body" data-testid="cansat-panel">
          <p className="cansat-intro">{tx("intro")}</p>

          <details className="cansat-section" open>
            <summary>{tx("section.can")}</summary>
            <p className="cansat-hint">{tx("can.hint")}</p>
            {guideAxis
              ? status(true, tx("can.present"))
              : <button type="button" className="cansat-action primary" onClick={addGuides} data-testid="cansat-guides-add">{tx("can.add")}</button>}
          </details>

          <details className="cansat-section" open>
            <summary>{tx("section.body")}</summary>
            <p className="cansat-hint">{tx("body.hint")}</p>
            <HelpChoice label={tx("body.model")} value={settings.can.model} options={CAN_MODELS} entries={modelEntries} onChange={(model) => updateCan({ model })} hints={hints} testId="cansat-can-model" />
            <div className="cansat-grid">
              {numberField(tx("parts.outer"), settings.can.outerMm, (outerMm) => updateCan({ outerMm: Math.min(CANSAT_RULES.diameterMm, outerMm) }), "mm", 20, CANSAT_RULES.diameterMm, 0.5)}
              {numberField(tx("parts.height"), settings.can.heightMm, (heightMm) => updateCan({ heightMm: Math.min(CANSAT_RULES.heightMm, heightMm) }), "mm", 20, CANSAT_RULES.heightMm, 1)}
              {numberField(tx("parts.wall"), settings.can.wallMm, (wallMm) => updateCan({ wallMm }), "mm", 0.8, 6, 0.2)}
              {numberField(tx("body.bottom"), settings.can.bottomMm, (bottomMm) => updateCan({ bottomMm }), "mm", 0.8, 6, 0.2)}
            </div>
            {settings.can.model === "perforated" || settings.can.model === "cage" ? (
              <div className="cansat-grid">
                {settings.can.model === "perforated" ? (
                  <label className="cansat-field">
                    <span>{tx("body.pattern")}</span>
                    <select value={settings.can.perforation} onChange={(event) => updateCan({ perforation: event.currentTarget.value as CanOptions["perforation"] })}>
                      {PERFORATIONS.map((pattern) => <option key={pattern} value={pattern}>{tx(`body.pattern.${pattern}` as CansatMessageKey)}</option>)}
                    </select>
                  </label>
                ) : null}
                {numberField(tx("body.hole"), settings.can.holeMm, (holeMm) => updateCan({ holeMm }), "mm", 4, 60, 1)}
                {numberField(tx("body.web"), settings.can.webMm, (webMm) => updateCan({ webMm }), "mm", 1, 20, 0.5)}
                {numberField(tx("body.from"), settings.can.fromPct, (fromPct) => updateCan({ fromPct }), "%", 0, 100, 5)}
                {numberField(tx("body.to"), settings.can.toPct, (toPct) => updateCan({ toPct }), "%", 0, 100, 5)}
              </div>
            ) : null}
            {!settings.bottomLid.integrated ? <p className="cansat-hint">{tx("body.openBottom")}</p> : null}
            {canGrouped ? <p className="cansat-hint">{tx("body.grouped")}</p> : (
              <button type="button" className="cansat-action primary" onClick={() => createOrUpdateCan()} data-testid="cansat-can-create">
                {can ? tx("body.update") : tx("body.create")}
              </button>
            )}

            <h4>{tx("lid.bottom")}</h4>
            <HelpChoice<ClosureHelpId>
              label={tx("lid.closure")}
              value={settings.bottomLid.integrated ? "integrated" : settings.bottomLid.closure}
              options={["integrated", ...CLOSURES]}
              entries={closureEntries(settings.bottomLid, (closure) => updateBottom({ integrated: false, closure }))}
              onChange={(id) => updateBottom(id === "integrated" ? { integrated: true } : { integrated: false, closure: id })}
              hints={hints}
              testId="cansat-bottom-closure"
            />
            {!settings.bottomLid.integrated ? (
              <>
                {closureFields(settings.bottomLid, updateBottom)}
                <button type="button" className="cansat-action" disabled={lidState?.busy} onClick={() => void makeLid("bottom")}>
                  {tx("lid.make", { end: tx("lid.bottom").toLowerCase() })}
                </button>
                {testButton(settings.bottomLid, "cansat-bottom-test")}
              </>
            ) : null}

            <h4>{tx("lid.top")}</h4>
            <HelpChoice<ClosureHelpId>
              label={tx("lid.closure")}
              value={settings.topLid.closure}
              options={CLOSURES}
              entries={closureEntries(settings.topLid, (closure) => updateTop({ closure }))}
              onChange={(id) => { if (id !== "integrated") updateTop({ closure: id }); }}
              hints={hints}
              testId="cansat-top-closure"
            />
            {closureFields(settings.topLid, updateTop)}
            <button type="button" className="cansat-action" disabled={lidState?.busy} onClick={() => void makeLid("top")} data-testid="cansat-top-lid">
              {tx("lid.make", { end: tx("lid.top").toLowerCase() })}
            </button>
            {testButton(settings.topLid, "cansat-top-test")}
            <button type="button" className="cansat-action" disabled={lidState?.busy} onClick={() => void makeCordHoles()} data-testid="cansat-cord-holes">
              {tx("cord.make")}
            </button>
            {lidState ? status(lidState.ok, lidState.message, lidState.busy) : null}
          </details>

          <details className="cansat-section" open>
            <summary>{tx("section.check")}</summary>
            {!envelope ? <p className="cansat-hint">{tx("check.empty")}</p> : (
              <>
                <dl className="cansat-figures">
                  <dt>{tx("check.diameter")}</dt>
                  <dd>{fmt(envelope.radialMm * 2, 1)} / {CANSAT_RULES.diameterMm} mm</dd>
                  <dt>{tx("check.height")}</dt>
                  <dd>{fmt(envelope.heightMm, 1)} / {CANSAT_RULES.heightMm} mm</dd>
                </dl>
                {envelope.fitsBody ? status(true, tx("check.fits")) : null}
                {envelope.sideOverflowMm > 0.01 ? status(false, tx("check.side", { value: fmt(envelope.sideOverflowMm, 1) })) : null}
                {envelope.topOverflowMm > 0.01 ? status(
                  envelope.topOverflowMm <= CANSAT_RULES.maxProtrusionMm,
                  `${tx("check.top", { value: fmt(envelope.topOverflowMm, 1) })} ${envelope.topOverflowMm <= CANSAT_RULES.maxProtrusionMm ? tx("check.protrusionOk") : tx("check.protrusionTooMuch")}`,
                  true,
                ) : null}
                {envelope.bottomOverflowMm > 0.01 ? status(
                  envelope.bottomOverflowMm <= CANSAT_RULES.maxProtrusionMm,
                  `${tx("check.bottom", { value: fmt(envelope.bottomOverflowMm, 1) })} ${envelope.bottomOverflowMm <= CANSAT_RULES.maxProtrusionMm ? tx("check.protrusionOk") : tx("check.protrusionTooMuch")}`,
                  true,
                ) : null}
                {!guideAxis ? <p className="cansat-hint">{tx("check.noGuide")}</p> : null}
              </>
            )}

            <h4>{tx("check.mass")}</h4>
            <div className="cansat-grid">
              <label className="cansat-field">
                <span>{tx("check.material")}</span>
                <select value={settings.material} onChange={(event) => update({ material: event.currentTarget.value as PrintMaterial })}>
                  {PRINT_MATERIALS.map((material) => (
                    <option key={material} value={material}>{material.toUpperCase()} ({PRINT_MATERIAL_DENSITY[material]} g/cm³)</option>
                  ))}
                </select>
              </label>
              {numberField(tx("check.infill"), settings.infill, (infill) => update({ infill: Math.max(0, Math.min(100, infill)) }), "%", 0, 100, 5)}
              {numberField(tx("check.electronics"), settings.electronicsG, (electronicsG) => update({ electronicsG }), "g")}
              {numberField(tx("check.parachuteMass"), settings.parachuteG, (parachuteG) => update({ parachuteG }), "g")}
            </div>
            {boards.massG > 0 ? (
              <button type="button" className="cansat-link" data-testid="cansat-boards-mass" onClick={() => update({ electronicsG: Math.round(boards.massG * 10) / 10 })}>
                {electronicsText(language).useMass.replace("{value}", () => fmt(boards.massG, 1))}
              </button>
            ) : null}
            <dl className="cansat-figures">
              <dt>{tx("check.printed")}</dt>
              <dd>
                {volume.state === "busy" ? tx("check.computing")
                  : volume.state === "failed" ? tx("check.volumeFailed")
                  : `${fmt(printedG, 1)} g`}
              </dd>
              <dt><strong>{tx("check.total")}</strong></dt>
              <dd><strong>{fmt(mass.totalG, 1)} g</strong> <small>(300–350 g)</small></dd>
            </dl>
            {mass.status === "ok" ? status(true, tx("check.massOk"))
              : mass.status === "light" ? status(false, tx("check.light", { value: fmt(mass.ballastNeededG, 0) }), true)
              : status(false, tx("check.heavy", { value: fmt(mass.overG, 0) }))}
            <p className="cansat-hint">{tx("check.estimate")}</p>
            <p className="cansat-hint">{tx("check.reminders")}</p>
          </details>

          <details className="cansat-section">
            <summary>{tx("section.parts")}</summary>
            <p className="cansat-hint">{tx("parts.hint")}</p>
            <div className="cansat-grid">
              {numberField(tx("parts.outer"), settings.housing.outerMm, (outerMm) => updateHousing({ outerMm: Math.min(CANSAT_RULES.diameterMm, outerMm) }), "mm", 20, CANSAT_RULES.diameterMm, 0.5)}
              {numberField(tx("parts.wall"), settings.housing.wallMm, (wallMm) => updateHousing({ wallMm }), "mm", 0.8, 6, 0.2)}
              {numberField(tx("parts.height"), settings.housing.heightMm, (heightMm) => updateHousing({ heightMm: Math.min(CANSAT_RULES.heightMm, heightMm) }), "mm", 10, CANSAT_RULES.heightMm, 1)}
            </div>
            <button type="button" className="cansat-action" onClick={addHousing}>{tx("parts.housing")}</button>

            <div className="cansat-grid">
              {numberField(tx("parts.trayAt"), settings.trayAt, (trayAt) => update({ trayAt }), "mm", 0, CANSAT_RULES.heightMm, 1)}
            </div>
            <button type="button" className="cansat-action" onClick={addTray}>{tx("parts.tray")}</button>

            <div className="cansat-grid">
              <label className="cansat-field">
                <span>{tx("parts.batteryType")}</span>
                <select value={settings.battery} onChange={(event) => update({ battery: event.currentTarget.value as CansatBatteryId })}>
                  {CANSAT_BATTERIES.map((battery) => (
                    <option key={battery.id} value={battery.id}>{battery.label} · {battery.volts} V · {battery.massG} g</option>
                  ))}
                </select>
              </label>
              {numberField(tx("parts.batteryCount"), settings.batteryCount, (batteryCount) => update({ batteryCount: Math.max(1, Math.min(4, Math.round(batteryCount))) }), "", 1, 4, 1)}
            </div>
            {holderTooWide ? status(false, tx("parts.batteryTooWide", { value: fmt(holderPreview.widthMm, 1) }), true) : null}
            <p className="cansat-hint">{tx("parts.batteryNoLipo")}</p>
            <button type="button" className="cansat-action" onClick={addBatteryHolder}>{tx("parts.battery")}</button>
          </details>

          <details className="cansat-section">
            <summary>{tx("section.chute")}</summary>
            <div className="cansat-grid">
              {numberField(tx("chute.mass"), chuteMass, (value) => update({ chuteMass: value }), "g", 1, 1000, 1)}
              {numberField(tx("chute.speed"), settings.speed, (speed) => update({ speed }), "m/s", 1, 30, 0.5)}
              <label className="cansat-field">
                <span>{tx("chute.shape")}</span>
                <select value={settings.chuteShape} onChange={(event) => update({ chuteShape: event.currentTarget.value as ParachuteShapeId })}>
                  {PARACHUTE_SHAPES.map((shape) => (
                    <option key={shape.id} value={shape.id}>{tx(`chute.shape.${shape.id}` as CansatMessageKey)} (Cd {shape.cd})</option>
                  ))}
                </select>
              </label>
              {numberField(tx("chute.altitude"), settings.altitude, (altitude) => update({ altitude }), "m", 10, 5000, 10)}
            </div>
            {settings.chuteMass !== null && mass.totalG > 0 ? (
              <button type="button" className="cansat-link" onClick={() => update({ chuteMass: null })}>
                {tx("chute.useEstimate", { value: fmt(mass.totalG, 0) })}
              </button>
            ) : null}
            <dl className="cansat-figures">
              <dt><strong>{tx("chute.diameter")}</strong></dt>
              <dd><strong>{fmt(chute.diameterMm, 0)} mm</strong></dd>
              <dt>{tx("chute.area")}</dt>
              <dd>{fmt(chute.areaM2 * 10_000, 0)} cm²</dd>
              <dt>{tx("chute.flight")}</dt>
              <dd>{fmt(chute.flightTimeS, 0)} s</dd>
            </dl>
            {status(chute.descentInRange, chute.descentInRange ? tx("chute.speedRange") : tx("chute.speedOut"), true)}
            {status(chute.flightTimeOk, chute.flightTimeOk ? tx("chute.flightOk") : tx("chute.flightLong", { value: fmt(chute.minSpeedForFlightTimeMs, 1) }), true)}
            <p className="cansat-hint">{tx("chute.shock", { value: fmt(openingShockN(chuteMass), 0) })}</p>
            <p className="cansat-hint">{tx("chute.note")}</p>
          </details>

          <BalanceSection
            shapes={shapes}
            printed={volume.state === "done" ? volume.bodies : null}
            failed={volume.state === "failed"}
            electronicsG={settings.electronicsG}
            ballastG={volume.state === "done" ? mass.ballastNeededG : 0}
            restAt={settings.restAt}
            onRestAt={(restAt) => update({ restAt })}
            onSetMarks={onSetMarks}
            status={status}
          />

          <FlightReview
            projectId={projectId}
            envelope={envelope}
            mass={volume.state === "done" ? mass.status : null}
            hasLid={shapes.some(isLooseLid)}
            hasCords={shapes.some(function drilled(shape): boolean { return shape.cansatRole === "cord" || Boolean(shape.groupedShapes?.some(drilled)); })}
          />

          <p className="cansat-source">{tx("source")}</p>
        </div>
      </>)}
    </MovableToolPanel>
  );
}
