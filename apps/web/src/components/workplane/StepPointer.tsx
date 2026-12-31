"use client";

/** [mis-mejoras] El aro que señala el botón de cada paso. No recibe clics: el botón de debajo se pulsa igual. */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { findStepTarget, stepTargets } from "@/lib/academy/stepTargets";

type Box = { left: number; top: number; width: number; height: number };

export function StepPointer({ project, step }: { project: string; step: string }) {
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    const targets = stepTargets(project, step);
    const look = () => {
      const found = targets.length && !document.hidden ? findStepTarget(targets)?.getBoundingClientRect() : null;
      setBox((was) => {
        if (!found) return null;
        const next = { left: found.left, top: found.top, width: found.width, height: found.height };
        return was && was.left === next.left && was.top === next.top && was.width === next.width && was.height === next.height ? was : next;
      });
    };
    look();
    if (!targets.length) return;
    const timer = window.setInterval(look, 250);
    window.addEventListener("resize", look);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("resize", look);
    };
  }, [project, step]);
  if (!box) return null;
  return createPortal(
    <span className="step-pointer" aria-hidden="true" data-testid="step-pointer" style={{ left: box.left - 5, top: box.top - 5, width: box.width + 10, height: box.height + 10 }} />,
    document.body,
  );
}
