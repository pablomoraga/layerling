"use client";

/** [mis-mejoras] La barra lateral de la entrada: empezar con una herramienta, y las copias de seguridad recogidas. */
import { useState, type ReactNode } from "react";
import { HomeArt } from "@/components/HomeArt";
import { LearnMenu } from "@/components/LearnMenu";
import { OwnNotice } from "@/components/OwnNotice";
import { START_PANELS, askStartPanel, homeText, type StartPanel } from "@/lib/homeStart";
import { useLanguage } from "@/lib/useLanguage";

/** `children` are the start page's own backup buttons, with all they do. */
export function HomeSidebar({ onStart, onContinue, children }: { onStart: () => void; onContinue: () => void; children: ReactNode }) {
  const text = homeText(useLanguage());
  const [learning, setLearning] = useState(false);
  const start = (panel: StartPanel) => {
    if (panel === "academy") return setLearning(true);
    askStartPanel(panel);
    onStart();
  };
  return (
    <aside className="home-sidebar">
      <nav aria-label={text.nav}>
        <h2>{text.nav}</h2>
        {START_PANELS.map((panel) => (
          <button key={panel} type="button" className="home-tool" data-testid={`home-${panel}`} aria-haspopup={panel === "academy" ? "dialog" : undefined} onClick={() => start(panel)}>
            <HomeArt name={panel} size={36} />
            <span><strong>{text[panel]}</strong><small>{text[`${panel}Hint`]}</small></span>
          </button>
        ))}
      </nav>
      <section aria-label={text.data} className="home-data">
        <h2>{text.data}</h2>
        {children}
      </section>
      <p className="home-credit"><OwnNotice /></p>
      {learning ? <LearnMenu onStart={onStart} onContinue={onContinue} onClose={() => setLearning(false)} /> : null}
    </aside>
  );
}

export function HomeHeading() {
  return <h2 className="home-heading">{homeText(useLanguage()).hello}</h2>;
}
