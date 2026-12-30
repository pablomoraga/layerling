"use client";

/** [mis-mejoras] El espacio del profesor: la entrada con contraseña y, dentro, las infografías y las clases. */
import { ExternalLink, GraduationCap, Lock, LogOut, Printer, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { comboLabel } from "@/lib/keyNames";
import { rememberTeacher, teacherLogin, teacherSignedIn } from "@/lib/teacher/teacherAccess";
import { ASSEMBLY, CANSAT_FACTS, CLOSURES, FITS, GLOSSARY, LESSONS, LINKS, LONG_PROJECTS, PROBLEMS, PROCESS, QUICK_STEPS, RUBRIC, SCREEN_ZONES, TEMPLATES, type Fact, type Lesson } from "@/lib/teacher/teacherContent";
import { CansatExploded, ClosureFigure, HoleFlow, OverhangFigure, ScreenMap } from "./teacherFigures";

const SECTIONS = [
  { id: "start", label: "Pasos rápidos" },
  { id: "names", label: "Nombres" },
  { id: "print", label: "Imprimir bien" },
  { id: "build", label: "Plantillas y montaje" },
  { id: "cansat", label: "CanSat" },
  { id: "lessons", label: "Clases" },
  { id: "help", label: "Soluciones" },
  { id: "links", label: "Enlaces" },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

function Facts({ items, numbered = false }: { items: Fact[]; numbered?: boolean }) {
  const List = numbered ? "ol" : "ul";
  return (
    <List className="teacher-facts">
      {items.map((item, index) => (
        <li key={item.title}>
          {numbered ? <span className="teacher-number" aria-hidden="true">{index + 1}</span> : null}
          <div><strong>{item.title}</strong><p>{item.text}</p>{item.keys?.map((key) => <kbd key={key}>{comboLabel(key)}</kbd>)}</div>
        </li>
      ))}
    </List>
  );
}

function Figure({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return <figure className="teacher-figure"><h3>{title}</h3>{children}{note ? <figcaption>{note}</figcaption> : null}</figure>;
}

function Lessons({ items }: { items: Lesson[] }) {
  return items.map((lesson, index) => (
    <article className="teacher-lesson" key={lesson.title}>
      <header><span className="teacher-number" aria-hidden="true">{index + 1}</span><div><h3>{lesson.title}</h3><p>{lesson.goal}</p></div></header>
      <ol>{lesson.plan.map(([time, what]) => <li key={what}><b>{time}</b><span>{what}</span></li>)}</ol>
      <footer><b>Se llevan:</b> {lesson.result}{lesson.academy ? <> <b>Academia:</b> {lesson.academy}.</> : null}</footer>
    </article>
  ));
}

function Section({ id }: { id: SectionId }) {
  switch (id) {
    case "start":
      return (<>
        <Figure title="El mapa de la pantalla"><ScreenMap /></Figure>
        <Facts items={SCREEN_ZONES} numbered />
        <h3>De la idea a la impresora</h3>
        <Facts items={QUICK_STEPS} numbered />
      </>);
    case "names":
      return (<>
        <Figure title="Todo sale de aquí" note="Un sólido pone material y un hueco lo quita. Hasta que no los agrupas, no pasa nada."><HoleFlow /></Figure>
        <h3>Vocabulario para clase</h3>
        <Facts items={GLOSSARY} />
      </>);
    case "print":
      return (<>
        <Figure title="Qué se imprime sin soportes" note="La inclinación se cuenta desde la vertical. Antes de añadir soportes, prueba a girar la pieza."><OverhangFigure /></Figure>
        <h3>Cuánta holgura dejar, por lado</h3>
        <table className="teacher-table"><thead><tr><th>Holgura</th><th>Se nota</th><th>Para qué</th></tr></thead>
          <tbody>{FITS.map((fit) => <tr key={fit.gap}><th>{fit.gap}</th><td>{fit.feel}</td><td>{fit.use}</td></tr>)}</tbody></table>
        <p className="teacher-note">Son valores orientativos: cada impresora y cada plástico cambian. La pieza de prueba te da el tuyo.</p>
      </>);
    case "build":
      return (<>
        <h3>Plantillas y Bricks</h3>
        <Facts items={TEMPLATES} />
        <h3>Montar y separar, con el botón derecho</h3>
        <Facts items={ASSEMBLY} numbered />
        <h3>Seguir el proceso</h3>
        <Facts items={PROCESS} />
      </>);
    case "cansat":
      return (<>
        <div className="teacher-split">
          <Figure title="Qué lleva dentro"><CansatExploded /></Figure>
          <div><h3>Los límites</h3><dl className="teacher-limits">{CANSAT_FACTS.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>
            <p className="teacher-note">Bases 2026/2027. Confírmalas en la web de ESERO antes de inscribiros.</p></div>
        </div>
        <h3>Qué cierre elegir</h3>
        <ul className="teacher-closures">{CLOSURES.map((closure) => (
          <li key={closure.id}><ClosureFigure id={closure.id} /><strong>{closure.title}</strong><p>{closure.use}</p><p className="teacher-care">{closure.care}</p></li>
        ))}</ul>
      </>);
    case "lessons":
      return (<>
        <p className="teacher-note">Seis sesiones de 55 minutos. Las cinco primeras usan un proyecto de la Academia (el birrete, arriba a la derecha).</p>
        <Lessons items={LESSONS} />
        <h3>Proyectos de varias sesiones</h3>
        <Lessons items={LONG_PROJECTS} />
        <h3>Rúbrica</h3>
        <table className="teacher-table"><thead><tr><th>Criterio</th><th>Empieza</th><th>Lo consigue</th><th>Destaca</th></tr></thead>
          <tbody>{RUBRIC.map((row) => <tr key={row.what}><th>{row.what}</th><td>{row.start}</td><td>{row.good}</td><td>{row.great}</td></tr>)}</tbody></table>
      </>);
    case "help":
      return (<><h3>«Profe, no me sale»</h3><Facts items={PROBLEMS} /></>);
    case "links":
      return (<ul className="teacher-links">{LINKS.map((link) => (
        <li key={link.url}><a href={link.url} target="_blank" rel="noreferrer"><strong>{link.title}<ExternalLink size={13} aria-hidden="true" /></strong><span>{link.text}</span></a></li>
      ))}</ul>);
  }
}

function Login({ onEnter }: { onEnter: () => void }) {
  const [state, setState] = useState<"idle" | "busy" | "wrong" | "failed">("idle");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setState("busy");
    try {
      if (await teacherLogin(String(data.get("user") ?? ""), String(data.get("password") ?? ""))) {
        rememberTeacher(true);
        onEnter();
      } else setState("wrong");
    } catch { setState("failed"); }
  };
  return (
    <form className="teacher-login" onSubmit={(event) => void submit(event)}>
      <Lock size={26} aria-hidden="true" />
      <h2>Espacio del profesor</h2>
      <label>Usuario<input name="user" autoComplete="username" autoFocus required /></label>
      <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
      {state === "wrong" ? <p role="alert">El usuario o la contraseña no coinciden. Revísalos y vuelve a probar.</p> : null}
      {state === "failed" ? <p role="alert">Este navegador no puede comprobar la contraseña. Abre la web con https o en este ordenador.</p> : null}
      <button type="submit" disabled={state === "busy"}>{state === "busy" ? "Comprobando…" : "Entrar"}</button>
    </form>
  );
}

export function TeacherSpace({ onClose }: { onClose: () => void }) {
  const [signedIn, setSignedIn] = useState(teacherSignedIn);
  const [section, setSection] = useState<SectionId>("start");
  const body = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  // El editor escucha el teclado en toda la ventana: aquí dentro, ninguna tecla debe llegarle.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close.current(); }
      if (!(event.ctrlKey && event.key.toLowerCase() === "p")) event.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  useEffect(() => { body.current?.scrollTo({ top: 0 }); }, [section]);

  const print = () => {
    const root = document.documentElement;
    root.classList.add("teacher-printing");
    window.addEventListener("afterprint", () => root.classList.remove("teacher-printing"), { once: true });
    window.print();
  };

  return createPortal(
    <div className="teacher-backdrop" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={signedIn ? "teacher-space" : "teacher-space locked"} role="dialog" aria-modal="true" aria-label="Espacio del profesor">
        <button type="button" className="teacher-close" aria-label="Cerrar" title="Cerrar (Esc)" onClick={onClose}><X size={18} aria-hidden="true" /></button>
        {signedIn ? (<>
          <nav aria-label="Apartados">
            <h2><GraduationCap size={20} aria-hidden="true" />Profesor</h2>
            {SECTIONS.map((item) => <button type="button" key={item.id} aria-current={section === item.id ? "page" : undefined} onClick={() => setSection(item.id)}>{item.label}</button>)}
            <span className="teacher-nav-end">
              <button type="button" onClick={print}><Printer size={15} aria-hidden="true" />Imprimir ficha</button>
              <button type="button" onClick={() => { rememberTeacher(false); setSignedIn(false); }}><LogOut size={15} aria-hidden="true" />Salir</button>
            </span>
          </nav>
          <div className="teacher-body" ref={body}>
            <h2>{SECTIONS.find((item) => item.id === section)?.label}</h2>
            <Section id={section} />
          </div>
        </>) : <Login onEnter={() => setSignedIn(true)} />}
      </section>
    </div>,
    document.body,
  );
}
