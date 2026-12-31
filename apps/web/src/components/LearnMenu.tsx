"use client";

/** [mis-mejoras] «Aprender» en la entrada: elegir un proyecto guiado o una de las guías. */
import { X } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { loadRepairing } from "@/lib/programFileRepair";
import { HomeArt, type HomeArtName } from "@/components/HomeArt";
import { QuickGuide } from "@/components/QuickGuide";
import { academyText, fill } from "@/lib/academy/academyCourse";
import { guideHref } from "@/lib/guideLinks";
import { askStartPanel, homeText, readCourseProgress } from "@/lib/homeStart";
import { useLanguage } from "@/lib/useLanguage";
import "@/components/teacher/teacher.css";

const TeacherSpace = lazy(() => loadRepairing(() => import("@/components/teacher/TeacherSpace")).then((module) => ({ default: module.TeacherSpace })));
const PROJECT_ART: Record<string, HomeArtName> = { keychain: "keychain", jar: "jar", stand: "stand", organizer: "organizer", cansat: "cansat", wheel: "wheel", caterpillar: "caterpillar", cookie: "cookie", hook: "hook", vase: "vase", boardcase: "boardcase" };

export function LearnMenu({ onStart, onContinue, onClose }: { onStart: () => void; onContinue: () => void; onClose: () => void }) {
  const language = useLanguage();
  const text = homeText(language);
  const course = academyText(language);
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<"menu" | "guide" | "teacher">("menu");
  const [progress] = useState(readCourseProgress);
  useEffect(() => {
    if (view === "menu") dialog.current?.showModal();
  }, [view]);

  if (view === "guide") return <QuickGuide startOpen onClosed={onClose} />;
  if (view === "teacher") return <Suspense fallback={null}><TeacherSpace onClose={onClose} /></Suspense>;
  const begin = (project: string, again: boolean) => {
    askStartPanel("academy", { project, again });
    onClose();
    if (again) onStart();
    else onContinue();
  };
  return (
    <dialog ref={dialog} className="learn-menu" aria-labelledby="learn-title" data-testid="learn-menu" onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="learn-body">
        <header>
          <HomeArt name="academy" size={44} />
          <div><h2 id="learn-title">{text.learnTitle}</h2><p>{text.learnIntro}</p></div>
          <button type="button" className="learn-close" aria-label={text.close} onClick={onClose}><X size={18} /></button>
        </header>
        <h3>{text.projects}</h3>
        <ul>
          {course.projects.map((project) => {
            const saved = progress[project.id];
            const going = saved && !saved.finished;
            return (
              <li key={project.id}>
                <HomeArt name={PROJECT_ART[project.id] ?? "academy"} size={52} />
                <div>
                  <strong>{project.title}</strong>
                  <span>{project.goal}</span>
                  <small>{fill(course.minutes, { n: project.minutes })}{going ? ` · ${fill(course.stepOf, { n: saved.step + 1, total: project.steps.length })}` : saved ? ` · ${text.finished}` : ""}</small>
                  <span className="learn-actions">
                    {going ? <button type="button" className="primary" onClick={() => begin(project.id, false)}>{course.continue}</button> : null}
                    <button type="button" className={going ? "" : "primary"} data-testid={`learn-${project.id}`} onClick={() => begin(project.id, true)}>{saved ? course.again : course.start}</button>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
        <h3>{text.guides}</h3>
        <div className="learn-guides">
          <button type="button" data-testid="learn-guide" onClick={() => setView("guide")}><HomeArt name="guide" size={40} /><span><strong>{text.quick}</strong><small>{text.quickHint}</small></span></button>
          <a href={guideHref(language)} target="_blank" rel="noreferrer"><HomeArt name="list" size={40} /><span><strong>{text.full}</strong><small>{text.fullHint}</small></span></a>
          <button type="button" data-testid="learn-teacher" onClick={() => setView("teacher")}><HomeArt name="teacher" size={40} /><span><strong>{text.teacher}</strong><small>{text.teacherHint}</small></span></button>
        </div>
      </div>
    </dialog>
  );
}
