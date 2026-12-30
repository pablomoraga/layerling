"use client";

/** [mis-mejoras] La barra lateral de la entrada: empezar con una herramienta, y las copias de seguridad recogidas. */
import { CircuitBoard, GraduationCap, LayoutTemplate, Satellite } from "lucide-react";
import type { ReactNode } from "react";
import { START_PANELS, askStartPanel, homeText, type StartPanel } from "@/lib/homeStart";
import { useLanguage } from "@/lib/useLanguage";

const ICONS = { cansat: Satellite, electronics: CircuitBoard, templates: LayoutTemplate, academy: GraduationCap };

/** `children` are the start page's own backup buttons, with all they do. */
export function HomeSidebar({ onStart, children }: { onStart: () => void; children: ReactNode }) {
  const text = homeText(useLanguage());
  const start = (panel: StartPanel) => {
    askStartPanel(panel);
    onStart();
  };
  return (
    <aside className="home-sidebar">
      <nav aria-label={text.nav}>
        <h2>{text.nav}</h2>
        {START_PANELS.map((panel) => {
          const Icon = ICONS[panel];
          return (
            <button key={panel} type="button" className="home-tool" data-testid={`home-${panel}`} onClick={() => start(panel)}>
              <Icon size={20} aria-hidden="true" />
              <span><strong>{text[panel]}</strong><small>{text[`${panel}Hint`]}</small></span>
            </button>
          );
        })}
      </nav>
      <section aria-label={text.data} className="home-data">
        <h2>{text.data}</h2>
        {children}
      </section>
    </aside>
  );
}

export function HomeHeading() {
  return <h2 className="home-heading">{homeText(useLanguage()).hello}</h2>;
}
