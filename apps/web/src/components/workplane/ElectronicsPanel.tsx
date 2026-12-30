"use client";

/** [mis-mejoras] Electrónica: placas y sensores a tamaño real, con su masa. */
import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MovableToolPanel } from "@/components/workplane/MovableToolPanel";
import { DecimalInput } from "@/components/workplane/CansatPanel";
import { CANSAT_BATTERIES } from "@/lib/cansat/cansatRules";
import { ownPart } from "@/lib/cansat/cansatParts";
import { sbcBoardShape } from "@/lib/editorSbcBoard";
import { electronicsText } from "@/lib/electronics/electronicsMessages";
import { KEYESTUDIO_INFO, KEYESTUDIO_ORDER, electronicsMass, isKeyestudioBoard } from "@/lib/electronics/keyestudioBoards";
import { numberLocale } from "@/lib/i18n";
import { SBC_BOARDS, SBC_BOARD_ORDER, type SbcBoardType } from "@/lib/sbcBoards";
import { freeSpot } from "@/lib/templates/designTemplates";
import { useLanguage } from "@/lib/useLanguage";
import type { WorkplaneShape } from "@/types/layerling";
import "./cansat.css";

const GROUPS = ["boards", "sensors", "power", "others"] as const;
type Group = (typeof GROUPS)[number];
const listOf = (group: Group): SbcBoardType[] => (group === "power" ? [] : group === "others" ? SBC_BOARD_ORDER : KEYESTUDIO_ORDER.filter((id) => KEYESTUDIO_INFO[id].group === group));
const TRIANGLES = 500_000;

export function ElectronicsPanel({ shapes, defaultAxis, onClose, onAddShapes, onBox }: {
  shapes: readonly WorkplaneShape[];
  defaultAxis: { x: number; z: number };
  onClose: () => void;
  onAddShapes: (shapes: WorkplaneShape[], message: string) => void;
  /** Opens the box template for this board. */
  onBox: (board: SbcBoardType) => void;
}) {
  const language = useLanguage();
  const text = electronicsText(language);
  const [group, setGroup] = useState<Group>("boards");
  const [state, setState] = useState<{ busy: boolean; bad?: boolean; message: string } | null>(null);
  const [own, setOwn] = useState({ name: "", width: 25, depth: 15, height: 10, massG: 10 });
  const latest = useRef(shapes);
  useEffect(() => { latest.current = shapes; }, [shapes]);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const total = useMemo(() => electronicsMass(shapes), [shapes]);
  const number = (value: number) => value.toLocaleString(numberLocale(), { maximumFractionDigits: 1 });

  const add = async (id: SbcBoardType) => {
    const { name } = SBC_BOARDS[id];
    setState({ busy: true, message: text.adding.replace("{name}", () => name) });
    try {
      const board = await sbcBoardShape({ board: id, clearance: 0, reach: 0 }, TRIANGLES);
      // The panel was closed or another design opened meanwhile: nothing is added.
      if (!mounted.current) return;
      const message = text.added.replace("{name}", () => name);
      onAddShapes([{ ...board, ...freeSpot(board, latest.current, defaultAxis) }], message);
      setState({ busy: false, message });
    } catch (error) {
      setState({ busy: false, bad: true, message: text.failed.replace("{reason}", () => (error instanceof Error ? error.message : String(error))) });
    }
  };

  const place = (part: WorkplaneShape) => {
    const message = text.added.replace("{name}", () => part.name);
    onAddShapes([{ ...part, ...freeSpot(part, latest.current, defaultAxis) }], message);
    setState({ busy: false, message });
  };
  const measure = (key: "width" | "depth" | "height" | "massG", label: string, unit: string, max: number) => (
    <label className="cansat-field">
      <span>{label}</span>
      <span className="cansat-input"><DecimalInput value={own[key]} min={key === "massG" ? 0.1 : 1} max={max} step={1} onChange={(value) => setOwn({ ...own, [key]: value })} /><small>{unit}</small></span>
    </label>
  );

  return (
    <MovableToolPanel className="top-action-panel cansat-panel" ariaLabel={text.title}>
      {(handleProps) => (<>
        <header className="movable" {...handleProps}>
          <div className="top-action-heading"><strong>{text.title}</strong></div>
          <div className="panel-header-actions">
            <button type="button" aria-label={text.close} title={text.close} onClick={onClose}><X size={18} /></button>
          </div>
        </header>
        <div className="top-action-body cansat-body" data-testid="electronics-panel">
          <p className="cansat-intro">{text.intro}</p>
          <div className="electronics-groups">
            {GROUPS.map((id) => (
              <button key={id} type="button" aria-pressed={group === id} onClick={() => setGroup(id)} data-testid={`electronics-${id}`}>{text[id]}</button>
            ))}
          </div>
          {state ? <p className={`cansat-status ${state.bad ? "bad" : "ok"}`} role="status" data-testid="electronics-state">{state.message}</p> : null}
          <ul className="electronics-list">
            {listOf(group).map((id) => {
              const board = SBC_BOARDS[id];
              const info = isKeyestudioBoard(id) ? KEYESTUDIO_INFO[id] : null;
              return (
                <li key={id}>
                  <div>
                    <strong>{board.name}</strong>
                    {info ? <span>{info[language === "es" ? "es" : "en"]}</span> : null}
                    <small>
                      {number(board.width)} × {number(board.depth)} mm
                      {info ? ` · ${(info.weighed ? text.exact : text.about).replace("{value}", () => number(info.massG))} · ${info.ref}` : ""}
                    </small>
                    {info?.bothEnds ? <small>{text.bothEnds}</small> : null}
                  </div>
                  <button type="button" disabled={state?.busy} aria-label={text.addLabel.replace("{name}", () => board.name)} onClick={() => void add(id)} data-testid={`electronics-add-${id}`}>{text.add}</button>
                  <button type="button" disabled={state?.busy} aria-label={text.boxLabel.replace("{name}", () => board.name)} onClick={() => onBox(id)} data-testid={`electronics-box-${id}`}>{text.box}</button>
                </li>
              );
            })}
            {group === "power" ? CANSAT_BATTERIES.map((cell) => (
              <li key={cell.id}>
                <div>
                  <strong>{cell.label}</strong>
                  <small>{cell.diameterMm ? `Ø${number(cell.diameterMm)}` : `${number(26.5)} × ${number(17.5)}`} × {number(cell.lengthMm)} mm, {text.upright} · {text.about.replace("{value}", () => number(cell.massG))} · {number(cell.volts)} V</small>
                </div>
                <button type="button" disabled={state?.busy} aria-label={text.addLabel.replace("{name}", () => cell.label)} data-testid={`electronics-add-${cell.id}`}
                  onClick={() => place(ownPart({ name: cell.label, width: cell.diameterMm || 26.5, depth: cell.diameterMm || 17.5, height: cell.lengthMm, massG: cell.massG }, cell.diameterMm > 0))}>{text.add}</button>
              </li>
            )) : null}
          </ul>
          {group === "power" ? (<>
            <h4>{text.own}</h4>
            <p className="cansat-hint">{text.ownHint}</p>
            <div className="cansat-grid">
              <label className="cansat-field"><span>{text.name}</span><input type="text" value={own.name} maxLength={60} onChange={(event) => setOwn({ ...own, name: event.currentTarget.value })} /></label>
              {measure("massG", text.mass, "g", 1000)}
              {measure("width", text.width, "mm", 300)}
              {measure("depth", text.depth, "mm", 300)}
              {measure("height", text.height, "mm", 300)}
            </div>
            <button type="button" className="cansat-action" data-testid="electronics-add-own" onClick={() => place(ownPart({ ...own, name: own.name.trim() || text.own }, false))}>{text.add}</button>
          </>) : null}
          {total.massG > 0 ? (
            <p className="cansat-hint" data-testid="electronics-total">
              {text.total.replace("{count}", String(total.count - total.unknown)).replace("{value}", () => number(total.massG))}
              {total.unknown ? ` ${text.totalUnknown.replace("{count}", String(total.unknown))}` : ""}
            </p>
          ) : null}
          <p className="cansat-hint">{text.note}</p>
        </div>
      </>)}
    </MovableToolPanel>
  );
}
