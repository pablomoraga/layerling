// [mis-mejoras] Academia: las comprobaciones que marcan solos los pasos del tutorial.
import { describe, expect, it } from "vitest";
import { academyChecks as k, academyText, type AcademyContext } from "@/lib/academy/academyCourse";
import type { WorkplaneShape } from "@/types/layerling";

let next = 0;
function shape(kind: WorkplaneShape["kind"], extra: Partial<WorkplaneShape> = {}): WorkplaneShape {
  next += 1;
  return { id: `s${next}`, name: kind, kind, color: "#3b82f6", x: 0, z: 0, size: 20, width: 20, depth: 20, height: 20, rotation: 0, ...extra } as WorkplaneShape;
}
const ctx = (shapes: WorkplaneShape[], extra: Partial<AcademyContext> = {}): AcademyContext => ({ shapes, mode: "geometry", cansatOpen: false, ...extra });

describe("academy checks", () => {
  it("sees the keychain plate only once it is flat and long", () => {
    expect(k.box(ctx([shape("box")]))).toBe(true);
    expect(k.plate(ctx([shape("box")]))).toBe(false);
    expect(k.plate(ctx([shape("box", { width: 50, depth: 20, height: 3 })]))).toBe(true);
  });

  it("finds holes, text, colour and multicolour groups, also inside groups", () => {
    const plate = shape("box", { width: 50, depth: 20, height: 3 });
    const hole = shape("cylinder", { hole: true, width: 5, depth: 5 });
    const text = shape("text", { elevation: 3, color: "#ff0000" });
    const group = shape("box", { groupedShapes: [plate, hole, text] });
    expect(k.holeCylinder(ctx([group]))).toBe(true);
    expect(k.textRaised(ctx([group]))).toBe(true);
    expect(k.textColour(ctx([group]))).toBe(true);
    expect(k.groupWithHole(ctx([group]))).toBe(true);
    expect(k.multicolor(ctx([group]))).toBe(false);
    expect(k.multicolor(ctx([{ ...group, multicolor: true }]))).toBe(true);
    // A bundle keeps parts apart: it does not cut, so it is no group with a hole.
    expect(k.groupWithHole(ctx([{ ...group, groupOperation: "bundle" }]))).toBe(false);
  });

  it("follows the jar: shell, threaded lid and edges", () => {
    const jar = shape("cylinder", { width: 40, depth: 40, height: 40, edgeTreatments: [{ kind: "shell", amount: 2, edgeCount: 0 }] } as Partial<WorkplaneShape>);
    expect(k.bigCylinder(ctx([jar]))).toBe(true);
    expect(k.shelled(ctx([jar]))).toBe(true);
    const lid = shape("cylinder", { lidFor: { body: jar.id, options: { type: "screwIn" } } });
    expect(k.threadedLid(ctx([jar, lid]))).toBe(true);
    expect(k.threadedLid(ctx([jar, shape("cylinder", { lidFor: { body: jar.id, options: { type: "plug" } } })]))).toBe(false);
    expect(k.edgeTreated(ctx([shape("box", { edgeTreatments: [{ kind: "chamfer", amount: 1, edgeCount: 1 }] } as Partial<WorkplaneShape>)]))).toBe(true);
  });

  it("follows sketch mode, mirror and rotation", () => {
    expect(k.sketchMode(ctx([], { mode: "sketch" }))).toBe(true);
    expect(k.extruded(ctx([shape("sketch")]))).toBe(true);
    expect(k.extruded(ctx([shape("sketch")], { mode: "sketch" }))).toBe(false);
    expect(k.mirrored(ctx([shape("box", { mirrorX: true })]))).toBe(true);
    expect(k.turned(ctx([shape("box", { rotation: 30 })]))).toBe(true);
    expect(k.turned(ctx([shape("box")]))).toBe(false);
  });

  it("follows the Gridfinity organiser", () => {
    const one = shape("gridfinity", { gridfinityCompartmentsX: 2, gridfinityLabelBack: true } as Partial<WorkplaneShape>);
    const two = shape("gridfinity", { color: "#ff9900", locked: true });
    expect(k.compartments(ctx([one]))).toBe(true);
    expect(k.label(ctx([one]))).toBe(true);
    expect(k.twoBins(ctx([one]))).toBe(false);
    expect(k.twoBins(ctx([one, two]))).toBe(true);
    expect(k.binColours(ctx([one, two]))).toBe(true);
    expect(k.locked(ctx([one, two]))).toBe(true);
  });

  it("follows the CanSat project", () => {
    expect(k.cansatOpen(ctx([], { cansatOpen: true }))).toBe(true);
    expect(k.cansatVolume(ctx([shape("cylinder", { cansatGuide: true })]))).toBe(true);
    expect(k.cansatCan(ctx([shape("vase", { cansatRole: "can" })]))).toBe(true);
    expect(k.cansatRing(ctx([shape("mesh", { groupedShapes: [shape("cylinder", { hole: true, cansatRole: "cord" })] })]))).toBe(true);
  });
});

describe("academy course", () => {
  it("has the same eleven projects with the same steps in Spanish and English", () => {
    const es = academyText("es").projects;
    const en = academyText("en").projects;
    expect(es).toHaveLength(11);
    expect(es.map((p) => p.id)).toEqual(en.map((p) => p.id));
    es.forEach((project, index) => {
      expect(project.steps.map((s) => s.id)).toEqual(en[index].steps.map((s) => s.id));
      expect(project.steps.map((s) => Boolean(s.check))).toEqual(en[index].steps.map((s) => Boolean(s.check)));
    });
  });
});

describe("los proyectos nuevos", () => {
  it("no dan por hecho un paso antes de tiempo", async () => {
    const { moreChecks } = await import("@/lib/academy/moreProjects");
    const shape = (extra: Record<string, unknown>) => ({ id: "a", name: "A", kind: "cylinder", color: "#ff0000", x: 0, z: 0, elevation: 0, width: 12, depth: 12, height: 20, rotation: 0, ...extra }) as never as WorkplaneShape;
    const look = (...shapes: WorkplaneShape[]) => ({ shapes, mode: "geometry", cansatOpen: false }) as AcademyContext;
    const holes = Array.from({ length: 6 }, (_, index) => shape({ id: `h${index}`, hole: true }));
    const ring = shape({ id: "ring", kind: "mesh", hole: true, groupOperation: "group", groupedShapes: holes });
    expect(moreChecks.holeRing(look(ring))).toBe(true);
    expect(moreChecks.drilledWheel(look(ring))).toBe(false);
    expect(moreChecks.drilledWheel(look(shape({ kind: "mesh", groupOperation: "group", groupedShapes: [shape({}), ring] })))).toBe(true);
    const link = (id: string, color: string) => shape({ id, kind: "mesh", color });
    const bundle = (...colors: string[]) => shape({ kind: "mesh", groupOperation: "bundle", groupedShapes: colors.map((color, index) => link(`l${index}`, color)) });
    expect(moreChecks.linkColours(look(bundle("#111111", "#111111", "#111111")))).toBe(false);
    expect(moreChecks.linkColours(look(bundle("#111111", "#222222", "#111111")))).toBe(true);
    const half = (id: string, elevation: number) => shape({ id, kind: "mesh", elevation });
    expect(moreChecks.halves(look(half("a", 90), half("b", 0)))).toBe(true);
    expect(moreChecks.bothDown(look(half("a", 90), half("b", 0)))).toBe(false);
    expect(moreChecks.bothDown(look(half("a", 0), half("b", 0)))).toBe(true);
  });
});
