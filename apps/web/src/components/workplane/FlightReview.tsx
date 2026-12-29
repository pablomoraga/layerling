"use client";

/** [mis-mejoras] La sección «¿Listo para volar?» del panel CanSat. Las casillas se guardan por diseño. */
import { Check, CircleDashed, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FLIGHT_MANUAL, flightReview, flightText, type FlightItem } from "@/lib/cansat/flightReview";
import type { EnvelopeCheck } from "@/lib/cansat/cansatRules";
import { useLanguage } from "@/lib/useLanguage";

const KEY = "layerling.flight.";

function loadDone(projectId: string | null | undefined): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY + (projectId ?? "")) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => (FLIGHT_MANUAL as readonly unknown[]).includes(id)) : [];
  } catch {
    return [];
  }
}

export function FlightReview({ projectId, ...measured }: { projectId: string | null | undefined; envelope: EnvelopeCheck | null; mass: "ok" | "light" | "heavy" | null; hasLid: boolean; hasCords: boolean }) {
  const text = flightText(useLanguage());
  const [done, setDone] = useState<string[]>(() => loadDone(projectId));
  useEffect(() => setDone(loadDone(projectId)), [projectId]);
  const { envelope, mass, hasLid, hasCords } = measured;
  const review = useMemo(() => flightReview({ envelope, mass, hasLid, hasCords, done }), [envelope, mass, hasLid, hasCords, done]);
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((entry) => entry !== id) : [...done, id];
    setDone(next);
    try {
      window.localStorage.setItem(KEY + (projectId ?? ""), JSON.stringify(next));
    } catch {
      // Sin almacenamiento, las casillas valen para esta visita.
    }
  };
  const label = (item: FlightItem) => text[item.id as keyof typeof text];
  const tone = { ok: "ok", bad: "bad", todo: "warn" }[review.state];
  return (
    <details className="cansat-section" data-testid="flight-review">
      <summary>{text.title}</summary>
      <p className={`cansat-status ${tone}`} data-testid="flight-state">{text[review.state].replace("{n}", String(review.left))}</p>
      <h4>{text.measured}</h4>
      <ul className="flight-list">
        {review.items.filter((item) => !item.manual).map((item) => {
          const Icon = item.state === "ok" ? Check : item.state === "bad" ? X : CircleDashed;
          return <li key={item.id} className={item.state}><Icon size={15} aria-label={{ ok: "✓", bad: "✕", todo: "…" }[item.state]} />{label(item)}</li>;
        })}
      </ul>
      <h4>{text.manual}</h4>
      <ul className="flight-list">
        {review.items.filter((item) => item.manual).map((item) => (
          <li key={item.id}><label><input type="checkbox" checked={item.state === "ok"} onChange={() => toggle(item.id)} />{label(item)}</label></li>
        ))}
      </ul>
    </details>
  );
}
