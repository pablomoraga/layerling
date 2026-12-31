"use client";

/**
 * [mis-mejoras] Historial de diseño al estilo de Fusion 360: un panel en el hueco bajo el cubo de vista, junto a los
 * botones de cámara, con
 *  - la línea de tiempo de los pasos (pulsar uno abre la Vista del historial de layerling en ese paso), y
 *  - un árbol con las versiones guardadas y las ramas: lo que se deshizo y se dejó al hacer otra cosa.
 * Restaurar una versión o una rama la pone en el diseño como un paso nuevo, así que Deshacer la quita.
 */
import { isNarrowWindow, useNarrowPanel } from "@/lib/ownUi/narrowWindow";
import { stepMeasure } from "@/lib/historyTree/stepMeasure";
import { compareVersions } from "@/lib/historyTree/compareVersions";
import { numberLocale } from "@/lib/i18n";
import { GitBranch } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { EditorHistoryEntry } from "@/lib/editorHistory";
import type { Language } from "@/lib/i18n";
import type { WorkplaneShape } from "@/types/layerling";
import { historyTreeText, type HistoryTreeKey } from "@/lib/historyTree/historyTreeMessages";
import { droppedBranch, loadVersions, newVersionId, saveVersions, withoutOldBranches, type DesignVersion } from "@/lib/historyTree/historyVersions";
import { mergeFiledVersions, packVersions, unpackVersions } from "@/lib/historyTree/versionsFile";
import "./historyTimeline.css";

type Tab = "steps" | "tree";

const STEPS_SHOWN = 300;

function clock(at: number | undefined) {
  if (!at) return "";
  const date = new Date(at);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function HistoryTimelinePanel({
  entries,
  index,
  viewIndex,
  describe,
  shapes,
  projectId,
  language,
  treeRequest,
  fileText,
  onFile,
  onView,
  onRestore,
}: {
  /** The versions kept inside the design, as its file holds them; null when it has none. */
  fileText: string | null;
  /** Puts them into the design `projectId` (null takes them out); false when another design is open by now. */
  onFile: (text: string | null, projectId: string | null | undefined) => Promise<boolean>;
  entries: readonly EditorHistoryEntry[];
  /** The live state's index. */
  index: number;
  /** The state the History view shows, null when it is closed. */
  viewIndex: number | null;
  /** The sentence for the step that led to state `i`. */
  describe: (i: number) => string;
  shapes: readonly WorkplaneShape[];
  projectId: string | null | undefined;
  language: Language;
  /** Changes each time the ribbon's «Version tree» is pressed: the panel opens on its tree. */
  treeRequest: number;
  onView: (i: number) => void;
  onRestore: (shapes: WorkplaneShape[], message: string) => void;
}) {
  const tx = (key: HistoryTreeKey, values?: Record<string, string | number>) => historyTreeText(language, key, values);
  const startsOpen = () => {
    if (isNarrowWindow()) return false;
    try {
      return window.localStorage.getItem("layerling.historyPanel") !== "closed";
    } catch {
      return true;
    }
  };
  const [open, setOpen] = useState(startsOpen);
  useNarrowPanel("history", open, () => setOpen(startsOpen()), () => setOpen(false));
  const [tab, setTab] = useState<Tab>("steps");
  const [versions, setVersions] = useState<DesignVersion[]>([]);
  /** The list as it stands now, for what finishes later; and the design it was read for (undefined: not read yet). */
  const list = useRef<DesignVersion[]>([]);
  const [readFor, setReadFor] = useState<string | null | undefined>(undefined);
  const [message, setMessage] = useState<string | null>(null);
  const [position, setPosition] = useState<{ left: number; top: number; maxHeight: number; cube: { left: number; top: number; height: number } | null } | null>(null);

  useEffect(() => {
    // Lo que se pliega por falta de sitio no cambia lo elegido para la ventana ancha.
    if (isNarrowWindow()) return;
    try {
      window.localStorage.setItem("layerling.historyPanel", open ? "open" : "closed");
    } catch {
      /* no storage: the panel just forgets */
    }
  }, [open]);

  const show = (next: DesignVersion[]) => {
    list.current = next;
    setVersions(next);
  };
  useEffect(() => {
    let current = true;
    show([]);
    setReadFor(undefined);
    void loadVersions(projectId).then((stored) => {
      if (!current) return;
      // A branch may have been left behind while the list was being read.
      const ids = new Set(stored.map((entry) => entry.id));
      show([...stored, ...list.current.filter((entry) => !ids.has(entry.id))]);
      setReadFor(projectId ?? null);
    });
    return () => { current = false; };
  }, [projectId]);

  useEffect(() => {
    if (treeRequest === 0) return;
    setOpen(true);
    setTab("tree");
  }, [treeRequest]);

  const store = (next: DesignVersion[]) => {
    const kept = withoutOldBranches(next);
    show(kept);
    void saveVersions(projectId, kept).then((saved) => {
      if (!saved && openProject.current === projectId) setMessage(tx("storageFull"));
    });
  };

  // The design's own versions come first; what only this browser has (its branches) is added to them.
  const openProject = useRef(projectId);
  openProject.current = projectId;
  const read = readFor !== undefined;
  useEffect(() => {
    if (!fileText || !read) return;
    let current = true;
    void unpackVersions(fileText).then((filed) => {
      if (!current || !filed) return;
      const merged = mergeFiledVersions(filed, list.current);
      show(merged);
      void saveVersions(projectId, merged);
    });
    return () => { current = false; };
  }, [fileText, projectId, read]);

  const writes = useRef(0);
  /** Stores the list and puts its named versions into the design. */
  const storeInDesign = async (next: DesignVersion[], done?: string) => {
    store(next);
    const write = ++writes.current;
    const named = next.filter((entry) => entry.kind === "version");
    try {
      const packed = named.length ? await packVersions(named) : null;
      if (write !== writes.current || openProject.current !== projectId) return;
      if (await onFile(packed, projectId) && done) setMessage(done);
    } catch {
      if (openProject.current === projectId) setMessage(tx("fileFailed"));
    }
  };
  /** The version being named: a new one (id null) or one that is there. */
  const [naming, setNaming] = useState<{ id: string | null; name: string } | null>(null);
  useEffect(() => setNaming(null), [projectId]);
  /** The version whose changes are shown, and what it is compared with: another version, or the design as it is now (null). */
  const [comparing, setComparing] = useState<{ id: string; with: string | null } | null>(null);
  useEffect(() => setComparing(null), [projectId]);
  const changes = useMemo(() => {
    const from = comparing && versions.find((entry) => entry.id === comparing.id);
    if (!from) return null;
    const to = comparing.with ? versions.find((entry) => entry.id === comparing.with)?.shapes ?? shapes : shapes;
    return compareVersions(from.shapes, to, language, numberLocale());
  }, [comparing, versions, shapes, language]);
  const locked = viewIndex !== null || !read;

  // Branches: a step made after Undo throws the redo steps away; keep the state they led to.
  const previous = useRef<{ entries: readonly EditorHistoryEntry[]; index: number; projectId: string | null | undefined }>({ entries, index, projectId });
  useEffect(() => {
    const before = previous.current;
    previous.current = { entries, index, projectId };
    if (before.projectId !== projectId || before.entries === entries) return;
    const branch = droppedBranch(before.entries, before.index, entries);
    if (!branch) return;
    const next = [
      ...list.current,
      { id: newVersionId(), name: tx("branchName", { step: branch.step }), kind: "branch" as const, at: Date.now(), step: branch.step, steps: branch.steps, shapes: branch.shapes },
    ];
    store(next);
    // tx and store only read state that this effect does not depend on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, index, projectId]);

  // The gap right of the camera buttons, under the view cube.
  useLayoutEffect(() => {
    const place = () => {
      const controls = document.querySelector(".camera-controls");
      const cube = document.querySelector(".view-cube");
      if (!controls) {
        setPosition(null);
        return;
      }
      const rect = controls.getBoundingClientRect();
      const cubeRect = cube?.getBoundingClientRect();
      const top = Math.max(rect.top, cubeRect ? cubeRect.bottom + 12 : rect.top);
      setPosition({
        left: rect.right + 8,
        top,
        maxHeight: Math.max(160, window.innerHeight - top - 90),
        cube: cubeRect && cubeRect.width > 0 ? { left: cubeRect.right + 8, top: cubeRect.top, height: cubeRect.height } : null,
      });
    };
    place();
    const timer = window.setInterval(place, 1500);
    window.addEventListener("resize", place);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  const steps = useMemo(() => {
    const first = Math.max(0, entries.length - STEPS_SHOWN);
    const list: { i: number; text: string; at?: number }[] = [];
    for (let i = entries.length - 1; i >= first; i -= 1) {
      let text = i === 0 ? tx("start") : describe(i);
      // Un paso sin medida propia dice la suya.
      if (i > 0 && !/\([^()]*\d[^()]*\)$/.test(text)) {
        const measure = stepMeasure(entries[i - 1].shapes, entries[i].shapes, language, numberLocale());
        if (measure) text += ` (${measure})`;
      }
      list.push({ i, text, at: entries[i].at });
    }
    return list;
    // tx follows the language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, describe, language]);

  const saveVersion = () => {
    const count = versions.filter((entry) => entry.kind === "version").length + 1;
    setTab("tree");
    setNaming({ id: null, name: tx("versionDefault", { count }) });
  };
  const confirmName = () => {
    if (!naming) return;
    const name = naming.name.trim();
    if (!name) return;
    setNaming(null);
    if (naming.id === null) {
      void storeInDesign([...versions, { id: newVersionId(), name, kind: "version", at: Date.now(), step: index, shapes: structuredClone([...shapes]) }], tx("versionSaved"));
      return;
    }
    void storeInDesign(versions.map((entry) => (entry.id === naming.id ? { ...entry, name, filed: false } : entry)));
  };
  const nameForm = (
    <form className="history-name-form" onSubmit={(event) => { event.preventDefault(); confirmName(); }}>
      <input
        aria-label={tx("versionName")}
        value={naming?.name ?? ""}
        maxLength={80}
        autoFocus
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => { const name = event.currentTarget.value; setNaming((current) => (current ? { ...current, name } : current)); }}
        onKeyDown={(event) => {
          // The editor's shortcuts must not take what is typed here.
          event.stopPropagation();
          if (event.key === "Escape") setNaming(null);
        }}
        data-testid="history-version-name"
      />
      <button type="submit" disabled={!naming?.name.trim() || locked}>{tx("save")}</button>
      <button type="button" onClick={() => setNaming(null)}>{tx("cancel")}</button>
    </form>
  );
  const restore = (version: DesignVersion) => {
    onRestore(structuredClone(version.shapes), tx("restored", { name: version.name }));
    setMessage(tx("restored", { name: version.name }));
  };
  const rename = (version: DesignVersion) => {
    setNaming({ id: version.id, name: version.name });
  };
  const remove = (version: DesignVersion) => {
    if (!window.confirm(tx("removeConfirm", { name: version.name }))) return;
    void storeInDesign(versions.filter((entry) => entry.id !== version.id));
  };

  if (!position) return null;

  // The version tree, right beside the view cube: opens the panel on its tree, or folds it when the tree is showing.
  const treeOpen = open && tab === "tree";
  const treeButton = position.cube ? (
    <button
      type="button"
      className={treeOpen ? "history-tree-cube-button active" : "history-tree-cube-button"}
      style={{ left: position.cube.left, top: position.cube.top + Math.max(0, (position.cube.height - 34) / 2) }}
      onClick={() => {
        if (treeOpen) {
          setOpen(false);
          return;
        }
        setOpen(true);
        setTab("tree");
      }}
      title={`${tx("tool")}: ${tx("toolHint")}`}
      aria-label={tx("tool")}
      aria-pressed={treeOpen}
      data-testid="history-tree-cube-button"
    >
      <GitBranch size={18} aria-hidden="true" />
    </button>
  ) : null;

  if (!open) {
    return (
      <>
      {treeButton}
      <button
        type="button"
        className="history-timeline-pill"
        style={{ left: position.left, top: position.top }}
        onClick={() => setOpen(true)}
        title={tx("expand")}
        aria-label={tx("expand")}
        data-testid="history-timeline-open"
      >
        <ClockIcon />
        <span>{entries.length - 1}</span>
      </button>
      </>
    );
  }

  // The tree: the main line from the start to now, with each version and branch hanging at its step.
  const hung = [...versions].sort((one, other) => one.step - other.step || one.at - other.at);

  return (
    <>
    {treeButton}
    <aside className="history-timeline" style={{ left: position.left, top: position.top, maxHeight: position.maxHeight }} aria-label={tx("title")} data-testid="history-timeline">
      <header className="history-timeline-head">
        <ClockIcon />
        <strong>{tx("title")}</strong>
        <button type="button" className="history-timeline-icon" onClick={() => setOpen(false)} title={tx("collapse")} aria-label={tx("collapse")}>
          ‹
        </button>
      </header>
      <div className="history-timeline-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "steps"} className={tab === "steps" ? "active" : ""} onClick={() => setTab("steps")}>
          {tx("tabSteps")}
        </button>
        <button type="button" role="tab" aria-selected={tab === "tree"} className={tab === "tree" ? "active" : ""} onClick={() => setTab("tree")} data-testid="history-tree-tab">
          {tx("tabTree")}
        </button>
      </div>
      {message ? (
        <p className="history-timeline-message" onClick={() => setMessage(null)}>
          {message}
        </p>
      ) : null}
      {tab === "steps" ? (
        <ol className="history-timeline-steps">
          {steps.map((step) => {
            const live = step.i === index;
            const shown = viewIndex === step.i;
            const undone = step.i > index;
            return (
              <li key={step.i}>
                <button
                  type="button"
                  className={`history-timeline-step${live ? " live" : ""}${shown ? " shown" : ""}${undone ? " undone" : ""}`}
                  onClick={() => onView(step.i)}
                  title={`${step.text}\n${tx("stepHint")}`}
                >
                  <span className="history-timeline-dot" aria-hidden="true" />
                  <span className="history-timeline-number">{step.i}</span>
                  <span className="history-timeline-text">{step.text}</span>
                  <span className="history-timeline-time">{live ? tx("stepNow") : clock(step.at)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="history-tree">
          {naming?.id === null ? nameForm : (
            <button type="button" className="history-timeline-save" onClick={saveVersion} disabled={locked} data-testid="history-save-version">
              + {tx("saveVersion")}
            </button>
          )}
          <p className="history-tree-hint">{tx("fileHint")}</p>
          <p className="history-tree-hint">{tx("branchHint")}</p>
          <ul className="history-tree-root">
            <li>
              <span className="history-tree-node root">{tx("start")}</span>
              <ul>
                <li>
                  <span className="history-tree-node main">
                    {tx("mainLine")} · {tx("steps", { count: entries.length - 1 })}
                  </span>
                  <ul>
                    {hung.map((version) => (
                      <li key={version.id} className={`history-tree-item ${version.kind}`}>
                        <div className="history-tree-card" title={version.kind === "branch" ? tx("branchHint") : tx("restoreHint")}>
                          <span className="history-tree-badge">{version.kind === "branch" ? "⑂" : "★"}</span>
                          {naming?.id === version.id ? nameForm : <span className="history-tree-name">{version.name}</span>}
                          <span className="history-tree-meta">
                            {tx("atStep", { step: version.step })}
                            {version.steps ? ` · ${tx("steps", { count: version.steps })}` : ""} · {tx("bodies", { count: version.shapes.length })} · {clock(version.at)}
                          </span>
                          <span className="history-tree-actions">
                            <button type="button" onClick={() => restore(version)} title={tx("restoreHint")}>
                              {tx("restore")}
                            </button>
                            <button type="button" aria-expanded={comparing?.id === version.id} onClick={() => setComparing((current) => (current?.id === version.id ? null : { id: version.id, with: null }))} data-testid="history-compare">{tx("compare")}</button>
                            <button type="button" disabled={locked} onClick={() => rename(version)}>{tx("rename")}</button>
                            <button type="button" className="danger" disabled={locked} onClick={() => remove(version)}>{tx("remove")}</button>
                          </span>
                          {comparing?.id === version.id && changes ? (
                            <div className="history-compare" data-testid="history-changes">
                              <label>
                                {tx("compareWith")}
                                <select value={comparing.with ?? ""} onChange={(event) => { const other = event.currentTarget.value || null; setComparing({ id: version.id, with: other }); }}>
                                  <option value="">{tx("compareNow")}</option>
                                  {hung.filter((entry) => entry.id !== version.id).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                                </select>
                              </label>
                              {changes.length ? (
                                <ul>
                                  {changes.map((change, place) => (
                                    <li key={`${place} ${change.name}`} className={change.kind}>
                                      <strong>{change.kind === "changed" ? change.name : tx(change.kind === "added" ? "pieceAdded" : "pieceRemoved", { name: change.name })}</strong>
                                      {change.lines.map((line) => <span key={line}>{line}</span>)}
                                    </li>
                                  ))}
                                </ul>
                              ) : <p>{tx("noChanges")}</p>}
                            </div>
                          ) : null}
                        </div>
                      </li>
                    ))}
                    <li className="history-tree-item now">
                      <span className="history-tree-node now">● {tx("stepNow")} ({index})</span>
                    </li>
                  </ul>
                </li>
              </ul>
            </li>
          </ul>
          {hung.length === 0 ? <p className="history-tree-hint">{tx("noVersions")}</p> : null}
        </div>
      )}
    </aside>
    </>
  );
}

function ClockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
