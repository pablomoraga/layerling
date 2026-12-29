"use client";

/** [mis-mejoras] La pestaña «Profesor», junto a CanSat: abre el espacio con infografías, clases y material. */
import { lazy, Suspense, useState } from "react";
import "./teacher.css";

const TeacherSpace = lazy(() => import("./TeacherSpace").then((module) => ({ default: module.TeacherSpace })));

export function TeacherTab() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className={`toolbar-cansat-tab${open ? " active" : ""}`}
        type="button"
        aria-expanded={open}
        title="Espacio del profesor: infografías, clases preparadas y soluciones rápidas"
        onClick={() => setOpen(true)}
        data-testid="teacher-tab"
      >
        Profesor
      </button>
      {open ? <Suspense fallback={null}><TeacherSpace onClose={() => setOpen(false)} /></Suspense> : null}
    </>
  );
}
