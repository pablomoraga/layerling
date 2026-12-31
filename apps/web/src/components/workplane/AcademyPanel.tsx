"use client";

/**
 * [mis-mejoras] Academia: tutorial práctico. Un panel abajo, en el centro de la vista, que guía paso a paso por cinco
 * proyectos útiles. Los pasos con comprobación se marcan solos al mirar el diseño; los demás, con «Hecho». El progreso
 * se guarda en el navegador.
 */
import { Check, ChevronDown, ChevronUp, GraduationCap, RotateCcw, SkipForward, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { takeStartProject } from "@/lib/homeStart";
import { comboLabel } from "@/lib/keyNames";
import type { Language } from "@/lib/i18n";
import type { WorkplaneShape } from "@/types/layerling";
import { academyText, fill, type AcademyContext } from "@/lib/academy/academyCourse";
import { StepPointer } from "@/components/workplane/StepPointer";
import "./academy.css";

const STORAGE_KEY = "layerling.academy";

type ProjectProgress = { step: number; done: string[]; baseline: string[]; finished: boolean };
type Progress = { active: string | null; projects: Record<string, ProjectProgress> };

function loadProgress(): Progress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Progress;
      if (parsed && typeof parsed === "object" && parsed.projects) return parsed;
    }
  } catch {
    /* sin almacenamiento: se empieza de cero */
  }
  return { active: null, projects: {} };
}

export function AcademyPanel({
  language,
  shapes,
  mode,
  cansatOpen,
  onClose,
}: {
  language: Language;
  shapes: readonly WorkplaneShape[];
  mode: "geometry" | "sketch";
  cansatOpen: boolean;
  onClose: () => void;
}) {
  const text = academyText(language);
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [folded, setFolded] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      /* sin almacenamiento */
    }
  }, [progress]);

  const project = text.projects.find((entry) => entry.id === progress.active) ?? null;
  const state = project ? progress.projects[project.id] : undefined;
  const step = project && state && !state.finished ? project.steps[state.step] : undefined;

  const context: AcademyContext = useMemo(() => {
    const baseline = new Set(state?.baseline ?? []);
    return { shapes: shapes.filter((shape) => !baseline.has(shape.id)), mode, cansatOpen };
  }, [shapes, mode, cansatOpen, state?.baseline]);

  const update = (id: string, change: (current: ProjectProgress) => ProjectProgress) =>
    setProgress((current) => {
      const previous = current.projects[id];
      if (!previous) return current;
      return { ...current, projects: { ...current.projects, [id]: change(previous) } };
    });

  const advance = (id: string, stepId: string, total: number) =>
    update(id, (current) => {
      const done = current.done.includes(stepId) ? current.done : [...current.done, stepId];
      const next = current.step + 1;
      return { ...current, done, step: Math.min(next, total - 1), finished: next >= total };
    });

  // Los pasos con comprobación se marcan solos en cuanto el diseño la cumple.
  const satisfied = Boolean(step?.check?.(context));
  useEffect(() => {
    if (!project || !step || !satisfied) return;
    const timer = window.setTimeout(() => advance(project.id, step.id, project.steps.length), 700);
    return () => window.clearTimeout(timer);
    // advance solo cambia el estado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id, step?.id, satisfied]);

  const start = (id: string) =>
    setProgress((current) => ({
      active: id,
      projects: { ...current.projects, [id]: { step: 0, done: [], baseline: shapes.map((shape) => shape.id), finished: false } },
    }));
  const resume = (id: string) => setProgress((current) => ({ ...current, active: id }));
  // The project picked on the start page.
  useEffect(() => {
    const asked = takeStartProject();
    if (!asked || !text.projects.some((entry) => entry.id === asked.project)) return;
    if (asked.again || !progress.projects[asked.project]) start(asked.project);
    else resume(asked.project);
    // Once, when the panel opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const toCatalog = () => setProgress((current) => ({ ...current, active: null }));

  const finishedCount = text.projects.filter((entry) => progress.projects[entry.id]?.finished).length;

  return (
    <section className={folded ? "academy-panel folded" : "academy-panel"} aria-label={text.title} data-testid="academy-panel">
      {project && step && !satisfied ? <StepPointer key={`${project.id}/${step.id}`} project={project.id} step={step.id} /> : null}
      <header className="academy-head">
        <GraduationCap size={18} aria-hidden="true" />
        <strong>{project ? `${project.emoji} ${project.title}` : text.title}</strong>
        {project && state && !state.finished && step ? (
          <span className="academy-count">{fill(text.stepOf, { n: state.step + 1, total: project.steps.length })}</span>
        ) : (
          <span className="academy-count">{fill(text.progress, { done: finishedCount, total: text.projects.length })}</span>
        )}
        <button type="button" className="academy-icon" onClick={() => setFolded((value) => !value)} aria-label={folded ? "+" : "−"} title={folded ? "+" : "−"}>
          {folded ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>
        <button type="button" className="academy-icon" onClick={onClose} aria-label={text.close} title={text.close}>
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      {folded ? (
        step ? <p className="academy-folded-step">{step.title}</p> : null
      ) : !project ? (
        <div className="academy-catalog">
          <p className="academy-sub">{text.subtitle}</p>
          <ol className="academy-projects">
            {text.projects.map((entry) => {
              const saved = progress.projects[entry.id];
              const doneSteps = saved?.done.length ?? 0;
              return (
                <li key={entry.id} className={saved?.finished ? "academy-project finished" : "academy-project"} title={entry.goal}>
                  <span className="academy-emoji" aria-hidden="true">{saved?.finished ? "🏅" : entry.emoji}</span>
                  <span className="academy-project-main">
                    <strong>{entry.title}</strong>
                    <span>{entry.goal}</span>
                    <span className="academy-learns">
                      {text.learns}: {entry.learns} · {fill(text.minutes, { n: entry.minutes })}
                    </span>
                    {saved && !saved.finished ? (
                      <span className="academy-bar" aria-hidden="true">
                        <span style={{ width: `${(doneSteps / entry.steps.length) * 100}%` }} />
                      </span>
                    ) : null}
                  </span>
                  <span className="academy-project-actions">
                    {saved && !saved.finished ? (
                      <button type="button" className="academy-primary" onClick={() => resume(entry.id)}>
                        {text.continue}
                      </button>
                    ) : null}
                    <button type="button" className={saved && !saved.finished ? "academy-secondary" : "academy-primary"} onClick={() => start(entry.id)}>
                      {saved ? text.again : text.start}
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="academy-tip">{text.newDesignHint}</p>
        </div>
      ) : state?.finished ? (
        <div className="academy-finished">
          <span className="academy-medal" aria-hidden="true">🏅</span>
          <strong>{text.finished}</strong>
          <p>{text.finishedText}</p>
          <div className="academy-actions">
            <button type="button" className="academy-primary" onClick={toCatalog}>
              {text.back}
            </button>
            <button type="button" className="academy-secondary" onClick={() => start(project.id)}>
              {text.again}
            </button>
          </div>
        </div>
      ) : step && state ? (
        <div className="academy-step">
          <ol className="academy-dots" aria-hidden="true">
            {project.steps.map((entry, index) => (
              <li
                key={entry.id}
                className={state.done.includes(entry.id) ? "done" : index === state.step ? "current" : ""}
                title={entry.title}
              />
            ))}
          </ol>
          <h3 className={satisfied ? "academy-step-title ok" : "academy-step-title"}>
            {satisfied ? <Check size={17} aria-hidden="true" /> : null}
            {step.title}
          </h3>
          <p className="academy-step-text">{step.text}</p>
          {step.keys?.length ? (
            <p className="academy-keys">
              {step.keys.map((combo) => (
                <kbd key={combo}>{comboLabel(combo)}</kbd>
              ))}
            </p>
          ) : null}
          <div className="academy-actions">
            <button type="button" className="academy-secondary" onClick={toCatalog} title={text.back}>
              {text.back}
            </button>
            <span className="academy-status">{step.check ? text.auto : text.doneHint}</span>
            <button
              type="button"
              className="academy-secondary"
              onClick={() => update(project.id, (current) => ({ ...current, step: Math.max(0, current.step - 1) }))}
              disabled={state.step === 0}
              title="←"
              aria-label="←"
            >
              <RotateCcw size={14} aria-hidden="true" />
            </button>
            {step.check ? (
              <button type="button" className="academy-secondary" onClick={() => advance(project.id, step.id, project.steps.length)} title={text.skip}>
                <SkipForward size={14} aria-hidden="true" />
                {text.skip}
              </button>
            ) : (
              <button type="button" className="academy-primary" onClick={() => advance(project.id, step.id, project.steps.length)}>
                <Check size={14} aria-hidden="true" />
                {text.done}
              </button>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
