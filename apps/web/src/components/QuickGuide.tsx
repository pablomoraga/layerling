"use client";

/**
 * [mis-mejoras] Guía rápida: un botón en el centro de la barra inferior del editor que abre, casi a pantalla
 * completa, las opciones y atajos más usados con su icono y qué hacen. Sirve de manual, tutorial y recordatorio.
 */
import {
  AlignCenterHorizontal, ArrowDownToLine, BookOpen, Bookmark, Box, CircleCheck, CircleDashed, CircleHelp, ClipboardPaste,
  Copy, CopyPlus, Cpu, Cylinder, Download, EyeOff, Focus, FlipHorizontal2, GitBranch, Group, Hand, History, House,
  Keyboard, Layers, LayoutGrid, Lock, LogOut, Move, Redo2, Rocket, Rotate3d, RotateCw, Ruler, Save, Search, Spline,
  Trash2, Umbrella, Undo2, Ungroup, Upload, X, ZoomIn, type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { comboLabel } from "@/lib/keyNames";
import { scrollIntoViewSmooth } from "@/lib/scrollIntoView";
import { useLanguage } from "@/lib/useLanguage";
import { quickGuideText, type GuideIcon, type GuideItem } from "@/lib/quickGuide/quickGuideContent";
import "./quickGuide.css";

const ICONS: Record<GuideIcon, LucideIcon> = {
  shape: Box, move: Move, hole: CircleDashed, group: Group, export: Download, undo: Undo2, redo: Redo2, copy: Copy,
  paste: ClipboardPaste, duplicate: CopyPlus, delete: Trash2, ungroup: Ungroup, mirror: FlipHorizontal2,
  align: AlignCenterHorizontal, rotate: RotateCw, drop: ArrowDownToLine, search: Search, save: Save, import: Upload,
  hide: EyeOff, lock: Lock, escape: LogOut, orbit: Rotate3d, pan: Hand, zoom: ZoomIn, views: LayoutGrid, focus: Focus,
  home: House, workplane: Layers, dimensions: Ruler, rocket: Rocket, ruler: Ruler, parachute: Umbrella, cpu: Cpu,
  check: CircleCheck, history: History, branch: GitBranch, version: Bookmark, keyboard: Keyboard, help: CircleHelp,
  solid: Cylinder, fillet: Spline,
};

function normalize(text: string) {
  return text.toLocaleLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function keysText(item: GuideItem) {
  return (item.keys ?? []).map((combo) => comboLabel(combo)).join(" · ");
}

/** `startOpen`: opened from the start page, without its button; `onClosed` when it is put away. */
export function QuickGuide({ onOpenShortcuts, startOpen = false, onClosed }: { onOpenShortcuts?: () => void; startOpen?: boolean; onClosed?: () => void }) {
  const language = useLanguage();
  const text = quickGuideText(language);
  const [open, setOpenState] = useState(startOpen);
  const closed = useRef(onClosed);
  useEffect(() => { closed.current = onClosed; });
  const setOpen = useCallback((next: boolean) => {
    setOpenState(next);
    if (!next) closed.current?.();
  }, []);
  const [query, setQuery] = useState("");
  const [hovered, setHovered] = useState<GuideItem | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    const focus = window.setTimeout(() => searchRef.current?.focus(), 30);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.clearTimeout(focus);
    };
  }, [open, setOpen]);

  const sections = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return text.sections;
    return text.sections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) =>
          normalize(`${item.title} ${item.text} ${keysText(item)} ${section.title}`).includes(needle),
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [query, text]);

  const jumpTo = (id: string) => {
    scrollIntoViewSmooth(bodyRef.current?.querySelector(`[data-guide-section="${id}"]`), { block: "start" });
  };

  return (
    <>
      {startOpen ? null : <button
        type="button"
        className={open ? "quick-guide-button active" : "quick-guide-button"}
        title={text.buttonHint}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <BookOpen size={13} aria-hidden="true" />
        <span>{text.button}</span>
      </button>}
      {open && typeof document !== "undefined"
        ? createPortal(
            <div className="quick-guide-backdrop" onPointerDown={(event) => event.target === event.currentTarget && setOpen(false)}>
              <section className="quick-guide" role="dialog" aria-modal="true" aria-label={text.title}>
                <header className="quick-guide-header">
                  <BookOpen size={22} aria-hidden="true" className="quick-guide-logo" />
                  <div className="quick-guide-heading">
                    <h2>{text.title}</h2>
                    <p>{text.subtitle}</p>
                  </div>
                  <label className="quick-guide-search">
                    <Search size={15} aria-hidden="true" />
                    <input
                      ref={searchRef}
                      type="search"
                      value={query}
                      placeholder={text.search}
                      aria-label={text.search}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </label>
                  {onOpenShortcuts ? (
                    <button
                      type="button"
                      className="quick-guide-secondary"
                      title={text.allShortcutsHint}
                      onClick={() => {
                        setOpen(false);
                        onOpenShortcuts();
                      }}
                    >
                      <Keyboard size={15} aria-hidden="true" />
                      {text.allShortcuts}
                    </button>
                  ) : null}
                  <button type="button" className="quick-guide-close" title={text.close} aria-label={text.close} onClick={() => setOpen(false)}>
                    <X size={18} aria-hidden="true" />
                  </button>
                </header>
                <nav className="quick-guide-nav" aria-label={text.title}>
                  {sections.map((section) => (
                    <button type="button" key={section.id} title={section.intro} onClick={() => jumpTo(section.id)}>
                      {section.title}
                      <span>{section.items.length}</span>
                    </button>
                  ))}
                </nav>
                <div className="quick-guide-body" ref={bodyRef}>
                  {sections.length === 0 ? <p className="quick-guide-empty">{text.noResults}</p> : null}
                  {sections.map((section) => (
                    <div className="quick-guide-section" key={section.id} data-guide-section={section.id}>
                      <h3>{section.title}</h3>
                      <p className="quick-guide-intro">{section.intro}</p>
                      <ol className={section.tutorial ? "quick-guide-grid tutorial" : "quick-guide-grid"}>
                        {section.items.map((item, index) => {
                          const Icon = ICONS[item.icon];
                          const keys = keysText(item);
                          return (
                            <li
                              key={`${section.id}-${index}`}
                              className="quick-guide-card"
                              title={keys ? `${item.text}\n${keys}` : item.text}
                              tabIndex={0}
                              onPointerEnter={() => setHovered(item)}
                              onFocus={() => setHovered(item)}
                            >
                              <span className="quick-guide-icon" aria-hidden="true">
                                <Icon size={20} />
                              </span>
                              <span className="quick-guide-card-main">
                                {section.tutorial ? (
                                  <span className="quick-guide-step">{text.step.replace("{n}", String(index + 1))}</span>
                                ) : null}
                                <strong>{item.title}</strong>
                                <span className="quick-guide-text">{item.text}</span>
                                {item.keys?.length ? (
                                  <span className="quick-guide-keys">
                                    {item.keys.map((combo) => (
                                      <kbd key={combo}>{comboLabel(combo)}</kbd>
                                    ))}
                                  </span>
                                ) : null}
                              </span>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  ))}
                </div>
                <footer className="quick-guide-status" aria-live="polite">
                  {hovered ? (
                    <>
                      <strong>{hovered.title}</strong>
                      <span>{hovered.text}</span>
                      {hovered.keys?.length ? <kbd>{keysText(hovered)}</kbd> : null}
                    </>
                  ) : (
                    <span>{text.hoverHint}</span>
                  )}
                </footer>
              </section>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
