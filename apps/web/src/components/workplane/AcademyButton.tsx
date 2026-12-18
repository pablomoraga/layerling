"use client";

/** [mis-mejoras] El botón de la Academia, junto al del modo concentración. */
import { GraduationCap } from "lucide-react";

export function AcademyButton({ active, label, hint, onClick }: { active: boolean; label: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className={active ? "action-icon-button academy-button active" : "action-icon-button academy-button"}
      aria-label={label}
      aria-pressed={active}
      title={`${label} - ${hint}`}
      data-testid="academy-button"
      onClick={onClick}
    >
      <GraduationCap size={17} aria-hidden="true" />
    </button>
  );
}
