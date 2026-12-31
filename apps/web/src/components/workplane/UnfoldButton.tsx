"use client";

/** [mis-mejoras] El botón grande que despliega el panel de propiedades cuando está plegado. */
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { useLanguage } from "@/lib/useLanguage";

export const unfoldText = (language: Language) =>
  language === "es" ? { open: "Ver propiedades", close: "Plegar propiedades" } : { open: "Show properties", close: "Fold properties" };

export function UnfoldButton({ folded, onChange }: { folded: boolean; onChange: (folded: boolean) => void }) {
  const text = unfoldText(useLanguage());
  const Icon = folded ? ChevronDown : ChevronUp;
  return (
    <button type="button" className={folded ? "own-unfold" : "own-unfold open"} aria-expanded={!folded} onClick={() => onChange(!folded)} data-testid="inspector-unfold">
      <Icon size={22} aria-hidden="true" />
      <span>{folded ? text.open : text.close}</span>
    </button>
  );
}
