"use client";

/**
 * [mis-mejoras] Ayuda en dos pasos: al pasar el ratón, el nombre y una línea; a los 5 s, una tarjeta con dibujo y botón.
 * La tarjeta también se abre con el icono «?» (pantallas táctiles) y con Alt+I desde el teclado.
 */
import { CircleHelp, X } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/lib/useLanguage";

export const HELP_TIP_MS = 120;
export const HELP_CARD_MS = 5000;
/** How long the mouse may be on its way from the button to the card. */
export const HELP_LEAVE_MS = 300;

export type HelpEntry = {
  name: string;
  line: string;
  picture?: ReactNode;
  text: string;
  facts?: readonly (readonly [string, string])[];
  tryIt?: { label: string; run: () => void; disabled?: boolean };
};
type Open = { id: string; mode: "tip" | "card"; pinned: boolean; anchor: HTMLElement };

const TEXT = {
  es: { more: "Más sobre {name}", close: "Cerrar ayuda" },
  en: { more: "More about {name}", close: "Close help" },
};

/** `hints` false: the person switched hover hints off, so only the «?» and Alt+I open the card. */
export function useHoverHelp(entries: Record<string, HelpEntry>, hints = true) {
  const language = useLanguage();
  const text = language === "es" ? TEXT.es : TEXT.en;
  const [open, setOpen] = useState<Open | null>(null);
  const layerId = useId();
  const card = useRef<HTMLDivElement | null>(null);
  const timers = useRef<number[]>([]);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);

  const stop = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);
  const later = (run: () => void, ms: number) => timers.current.push(window.setTimeout(run, ms));
  useEffect(() => stop, [stop]);

  const close = useCallback((back = false) => {
    stop();
    setOpen((current) => {
      if (back) current?.anchor.focus();
      return null;
    });
  }, [stop]);
  const openCard = (id: string, anchor: HTMLElement) => {
    stop();
    setOpen({ id, mode: "card", pinned: true, anchor });
  };
  const leave = () => {
    stop();
    later(() => setOpen((current) => (current?.pinned ? current : null)), open?.mode === "card" ? HELP_LEAVE_MS : 0);
  };

  const pinned = open?.mode === "card" && open.pinned;
  const isCard = open?.mode === "card";
  useEffect(() => {
    if (pinned) card.current?.focus();
  }, [pinned, open?.id]);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (event: Event) => {
      const target = event.target as Node | null;
      if (target && (card.current?.contains(target) || open.anchor.contains(target))) return;
      close();
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close(isCard && Boolean(card.current?.contains(document.activeElement)));
    };
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", outside, true);
    window.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("scroll", outside, true);
      window.removeEventListener("keydown", escape, true);
    };
  }, [open, isCard, close]);

  useLayoutEffect(() => {
    if (!open || !card.current) return setPlace(null);
    const at = open.anchor.getBoundingClientRect();
    const size = card.current.getBoundingClientRect();
    const below = at.bottom + size.height <= window.innerHeight;
    setPlace({
      left: Math.max(4, Math.min(window.innerWidth - size.width - 4, at.left)),
      top: Math.max(4, Math.min(window.innerHeight - size.height - 4, below ? at.bottom : at.top - size.height)),
    });
  }, [open]);

  /** For the control the help is about. */
  const helpProps = (id: string) => ({
    "aria-describedby": open?.id === id ? layerId : undefined,
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch" || !hints || pinned) return;
      const anchor = event.currentTarget;
      stop();
      if (open?.id === id && isCard) return;
      later(() => setOpen({ id, mode: "tip", pinned: false, anchor }), HELP_TIP_MS);
      later(() => setOpen({ id, mode: "card", pinned: false, anchor }), HELP_CARD_MS);
    },
    onPointerLeave: () => { if (!pinned) leave(); },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      if (hints && !isCard && event.currentTarget.matches(":focus-visible")) setOpen({ id, mode: "tip", pinned: false, anchor: event.currentTarget });
    },
    onBlur: () => { if (open?.mode === "tip") close(); },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (!event.altKey || event.code !== "KeyI") return;
      event.preventDefault();
      event.stopPropagation();
      openCard(id, event.currentTarget);
    },
  });

  const helpButton = (id: string) => (
    <button type="button" className="hover-help-button" aria-label={text.more.replace("{name}", () => entries[id].name)} aria-expanded={Boolean(isCard && open?.id === id)}
      data-testid={`help-${id}`} onClick={(event) => (isCard && open?.id === id ? close() : openCard(id, event.currentTarget))}>
      <CircleHelp size={15} />
    </button>
  );

  const entry = open ? entries[open.id] : null;
  const layer = open && entry && typeof document !== "undefined" ? createPortal(
    <div ref={card} id={layerId} tabIndex={-1} role={isCard ? "dialog" : "tooltip"} aria-label={isCard ? entry.name : undefined}
      className={`hover-help ${open.mode}`} style={{ left: place?.left ?? 0, top: place?.top ?? 0, visibility: place ? "visible" : "hidden" }}
      data-testid={isCard ? "help-card" : "help-tip"} onPointerEnter={stop} onPointerLeave={() => { if (!pinned) leave(); }}>
      <div className="hover-help-body">
        <strong>{entry.name}</strong>
        <span className="hover-help-line">{entry.line}</span>
        {isCard ? (<>
          <button type="button" className="hover-help-close" aria-label={text.close} onClick={() => close(true)}><X size={14} /></button>
          {entry.picture}
          <p>{entry.text}</p>
          {entry.facts?.length ? <dl>{entry.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : null}
          {entry.tryIt ? (
            <button type="button" className="cansat-action primary" data-testid="help-try" disabled={entry.tryIt.disabled} onClick={() => { const run = entry.tryIt?.run; close(); run?.(); }}>{entry.tryIt.label}</button>
          ) : null}
        </>) : null}
      </div>
    </div>, document.body) : null;

  return { helpProps, helpButton, layer };
}

/** A choice as buttons instead of a drop-down list, so each option can show its help. */
export function HelpChoice<Id extends string>({ label, value, options, entries, onChange, hints, testId }: {
  label: string; value: Id; options: readonly Id[]; entries: Record<Id, HelpEntry>; onChange: (value: Id) => void; hints: boolean; testId?: string;
}) {
  const { helpProps, helpButton, layer } = useHoverHelp(entries, hints);
  return (
    <div className="cansat-field help-choice" role="group" aria-label={label} data-testid={testId}>
      <span className="help-label">{label}{helpButton(value)}</span>
      <div>
        {options.map((id) => (
          <button key={id} type="button" aria-pressed={id === value} data-value={id} onClick={() => onChange(id)} {...helpProps(id)}>{entries[id].name}</button>
        ))}
      </div>
      {layer}
    </div>
  );
}
