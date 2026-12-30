"use client";

/**
 * [mis-mejoras] La vista explosionada: una ventana sobre el editor con copias de las piezas y un deslizador que las
 * separa. Dibuja con su propia escena, así que mover el deslizador nunca cambia el diseño ni su historial.
 */
import { ImageDown, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { disposeObject, trimSharedShapeMaterialCache } from "@/components/workplane/ViewportOverlays";
import { createShapeObject, onGroupDisplayReady } from "@/components/workplane/viewportShapeObjects";
import { releaseDisposeListeners, trackDisposeListeners } from "@/components/workplane/rendererListeners";
import { expandBundles } from "@/lib/editorBooleans";
import { withLidsInPlace } from "@/lib/explodedLids";
import { explodeOffsets, explodedText, type ExplodeAxis, type ExplodeBox } from "@/lib/explodedView";
import { isNonSolidShape } from "@/lib/workplaneShapes";
import { useLanguage } from "@/lib/useLanguage";
import type { WorkplaneShape } from "@/types/layerling";
import "./explodedView.css";

/** Cada cuerpo a la vista es una pieza; un conjunto unido se mueve entero, salvo que sea lo único que hay. */
export function explodedParts(shapes: readonly WorkplaneShape[]): WorkplaneShape[] {
  const shown = shapes.filter((shape) => !shape.hidden && !shape.hole && !isNonSolidShape(shape));
  return shown.length === 1 ? expandBundles(shown).filter((shape) => !shape.hole) : shown;
}

type Stage = { apply: (amount: number, axis: ExplodeAxis, fit: boolean) => void; picture: () => Promise<Blob | null> };

export function ExplodedView({ shapes, name, onClose }: { shapes: readonly WorkplaneShape[]; name: string; onClose: () => void }) {
  const text = explodedText(useLanguage());
  const dialog = useRef<HTMLDialogElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [amount, setAmount] = useState(100);
  const [axis, setAxis] = useState<ExplodeAxis>("y");
  const [failed, setFailed] = useState(false);
  const view = useRef({ amount, axis });
  view.current = { amount, axis };
  const [frozen] = useState(shapes);
  const [parts, setParts] = useState(() => explodedParts(frozen));
  const [still, setStill] = useState(false);
  useEffect(() => {
    const loose = explodedParts(frozen);
    if (!loose.some((part) => part.lidFor)) return;
    let live = true;
    void withLidsInPlace(loose).then((placed) => { if (live) setParts(placed); });
    return () => { live = false; };
  }, [frozen]);
  const looseHoles = useMemo(() => frozen.some((shape) => shape.hole && !shape.hidden), [frozen]);
  const enough = parts.length > 1;

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  useEffect(() => {
    const box = host.current;
    if (!box || !enough) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true });
    } catch {
      setFailed(true);
      return;
    }
    trackDisposeListeners(renderer);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    box.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight("#ffffff", "#d6edf5", 2.1));
    const key = new THREE.DirectionalLight("#ffffff", 2.6);
    key.position.set(70, 130, 75);
    const fill = new THREE.DirectionalLight("#c8f4ff", 1.2);
    fill.position.set(-95, 45, -60);
    scene.add(key, fill);
    const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 20000);
    camera.layers.enableAll();
    const controls = new OrbitControls(camera, renderer.domElement);

    let frame = 0;
    const draw = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; renderer.render(scene, camera); });
    };
    const holder = new THREE.Group();
    const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: "#6f8aa6", dashSize: 2, gapSize: 1.6 }));
    lines.frustumCulled = false;
    scene.add(holder, lines);
    let bodies: { object: THREE.Object3D; home: THREE.Vector3; box: THREE.Box3 }[] = [];

    const clear = () => {
      for (const body of bodies) {
        holder.remove(body.object);
        disposeObject(body.object);
      }
      bodies = [];
    };
    const fitCamera = (area: THREE.Box3, keepAngle: boolean) => {
      const ball = area.getBoundingSphere(new THREE.Sphere());
      const angle = keepAngle ? camera.position.clone().sub(controls.target).normalize() : new THREE.Vector3(0.75, 0.5, 1).normalize();
      const half = THREE.MathUtils.degToRad(camera.fov / 2);
      const narrow = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
      controls.target.copy(ball.center);
      camera.position.copy(ball.center).addScaledVector(angle, (ball.radius / Math.sin(narrow)) * 1.04);
      camera.near = Math.max(0.1, ball.radius / 100);
      camera.far = ball.radius * 60;
      camera.updateProjectionMatrix();
      controls.update();
    };
    let placed = false;
    const apply = (percent: number, along: ExplodeAxis, fit: boolean) => {
      const boxes: ExplodeBox[] = bodies.map(({ box: part }) => ({ min: part.min.toArray(), max: part.max.toArray() }));
      const offsets = explodeOffsets(boxes, along);
      setStill(bodies.length > 0 && offsets.every((offset) => offset === 0));
      const area = new THREE.Box3();
      const points: THREE.Vector3[] = [];
      bodies.forEach((body, index) => {
        const move = new THREE.Vector3();
        move[along] = offsets[index]! * (percent / 100);
        body.object.position.copy(body.home).add(move);
        body.object.updateMatrix();
        body.object.updateMatrixWorld(true);
        area.union(body.box.clone().translate(move));
        if (move.lengthSq() > 1) {
          const middle = body.box.getCenter(new THREE.Vector3());
          points.push(middle, middle.clone().add(move));
        }
      });
      lines.geometry.dispose();
      lines.geometry = new THREE.BufferGeometry().setFromPoints(points);
      lines.computeLineDistances();
      if ((fit || !placed) && !area.isEmpty()) {
        fitCamera(area, placed);
        placed = true;
      }
      draw();
    };
    const build = () => {
      clear();
      for (const part of parts) {
        const object = createShapeObject({ ...part, hidden: false }, false, draw, false, undefined, 0, true);
        holder.add(object);
        object.updateMatrixWorld(true);
        bodies.push({ object, home: object.position.clone(), box: new THREE.Box3().setFromObject(object) });
      }
      apply(view.current.amount, view.current.axis, false);
    };
    const resize = () => {
      const { clientWidth: width, clientHeight: height } = box;
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (bodies.length) apply(view.current.amount, view.current.axis, true);
    };
    resize();
    build();
    controls.addEventListener("change", draw);
    const watcher = new ResizeObserver(resize);
    watcher.observe(box);
    // Los grupos se terminan de unir en segundo plano: entonces se vuelven a dibujar.
    const stopWaiting = onGroupDisplayReady(build);
    stage.current = {
      apply,
      picture: () => {
        const ratio = renderer.getPixelRatio();
        renderer.setPixelRatio(3);
        renderer.setClearColor("#ffffff", 1);
        renderer.render(scene, camera);
        return new Promise((resolve) => renderer.domElement.toBlob((blob) => {
          renderer.setClearColor("#000000", 0);
          renderer.setPixelRatio(ratio);
          draw();
          resolve(blob);
        }, "image/png"));
      },
    };
    return () => {
      stage.current = null;
      stopWaiting();
      watcher.disconnect();
      cancelAnimationFrame(frame);
      controls.dispose();
      clear();
      lines.geometry.dispose();
      (lines.material as THREE.Material).dispose();
      trimSharedShapeMaterialCache();
      releaseDisposeListeners(renderer);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [parts, enough]);

  const change = (next: number, along: ExplodeAxis) => {
    setAmount(next);
    setAxis(along);
    stage.current?.apply(next, along, true);
  };
  const save = async () => {
    const blob = await stage.current?.picture();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "TrazoCube"} - ${text.file}.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const message = failed ? text.failed : enough ? null : text.few;

  return (
    // El editor escucha el teclado en toda la ventana: aquí dentro ninguna tecla debe llegarle.
    <dialog ref={dialog} className="exploded-view" aria-labelledby="exploded-title" data-testid="exploded-view" onClose={onClose}
      onKeyDown={(event) => event.stopPropagation()} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="exploded-body">
        <header>
          <div><h2 id="exploded-title">{text.title}</h2><p>{text.hint}</p></div>
          <button type="button" className="exploded-close" aria-label={text.close} title={text.close} onClick={onClose}><X size={18} /></button>
        </header>
        <div className="exploded-stage" ref={host}>{message ? <p role="status">{message}</p> : <small>{text.turn}</small>}</div>
        {message ? null : (
          <footer>
            <label className="exploded-amount">
              <span>{text.amount}</span>
              <input type="range" min={0} max={100} value={amount} autoFocus data-testid="exploded-amount" onChange={(event) => change(event.currentTarget.valueAsNumber, axis)} />
              <output>{amount} %</output>
            </label>
            <div className="exploded-axis" role="group" aria-label={text.direction}>
              {(["y", "x", "z"] as const).map((along) => (
                <button key={along} type="button" aria-pressed={axis === along} onClick={() => change(amount, along)}>
                  {along === "y" ? text.up : along === "x" ? text.side : text.depth}
                </button>
              ))}
            </div>
            <button type="button" className="exploded-save" onClick={() => void save()}><ImageDown size={17} aria-hidden="true" />{text.image}</button>
            {still ? <p role="status">{text.still}</p> : null}
            {looseHoles ? <p>{text.holes}</p> : null}
          </footer>
        )}
      </div>
    </dialog>
  );
}
