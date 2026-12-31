import { describe, expect, it } from "vitest";
import { stepTargets } from "@/lib/academy/stepTargets";
import { academyText } from "@/lib/academy/academyCourse";
import { cansatBatteryHolder, cansatCanBody, cansatGuides, cansatHousing, cansatTray, CAN_DEFAULTS } from "@/lib/cansat/cansatParts";
import { clearSpot, lidColor, PART_COLORS, withPartColors } from "@/lib/cansat/partColors";
import { MESSAGES_EN } from "@/lib/messages.en";
import { ownBrandText } from "@/lib/ownBrand";
import { autoDesignName, sizesText } from "@/lib/ownUi/autoName";
import { quickGuideText } from "@/lib/quickGuide/quickGuideContent";
import type { WorkplaneShape } from "@/types/layerling";

const at = { x: 0, z: 0, elevation: 0 };
const UNTITLED = "Diseño sin título {number}";

describe("colores de las partes del CanSat", () => {
  const housing = { outerMm: 64, wallMm: 2, heightMm: 100 };
  it("da a cada parte un color distinto y no toca huecos ni guías", () => {
    let shapes: WorkplaneShape[] = cansatGuides(at, { can: "a", zone: "b" });
    const guides = shapes.map((shape) => shape.color);
    for (const added of [
      [cansatCanBody(at, CAN_DEFAULTS, "lata")],
      cansatHousing(at, housing, { body: "c", base: "d", lid: "e" }),
      cansatTray(at, housing, 20, { tray: "f", hole: "g" }),
      cansatTray(at, housing, 50, { tray: "f2", hole: "g2" }),
      cansatBatteryHolder(at, "18650" as never, 1, { holder: "h", hole: "i" }).shapes,
    ]) shapes = [...shapes, ...withPartColors(shapes, added)];
    const solid = shapes.filter((shape) => !shape.hole && !shape.cansatGuide).map((shape) => shape.color);
    expect(solid).toHaveLength(7);
    expect(new Set(solid).size).toBe(7);
    expect(solid[0]).toBe(PART_COLORS[0]);
    expect(shapes.slice(0, 2).map((shape) => shape.color)).toEqual(guides);
  });
  it("respeta el color que ya se eligió", () => {
    const own = { ...cansatCanBody(at, CAN_DEFAULTS, "lata"), color: "#123456" };
    expect(withPartColors([], [own])[0].color).toBe("#123456");
  });
  it("cambia el color de la tapa solo si es el de su cuerpo", () => {
    const can = cansatCanBody(at, CAN_DEFAULTS, "lata");
    const lid = { ...can, id: "lid", cansatRole: undefined, lidFor: { body: can.id } } as unknown as WorkplaneShape;
    expect(lidColor([can, lid], "lid")).toBe(PART_COLORS[1]);
    expect(lidColor([can, { ...lid, color: "#123456" }], "lid")).toBeNull();
  });
});

it("una tapa nueva no cae encima de otra", () => {
  const can = cansatCanBody(at, CAN_DEFAULTS, "lata");
  const lid = (id: string, x: number) => ({ ...can, id, x, height: 8, cansatRole: undefined }) as WorkplaneShape;
  expect(clearSpot([can, lid("a", 80)], "a")).toBeNull();
  const x = clearSpot([can, lid("a", 80), lid("b", 80)], "b")!;
  expect(x - 80).toBeGreaterThanOrEqual(can.width);
});

describe("nombres automáticos", () => {
  const can = cansatCanBody(at, CAN_DEFAULTS, "lata");
  it("solo cambia un diseño vacío y sin título", () => {
    expect(autoDesignName("Diseño sin título 24", UNTITLED, [], "Organizador 300 × 200")).toBe("Organizador 300 × 200");
    expect(autoDesignName("Diseño sin título 24", UNTITLED, cansatGuides(at, { can: "a", zone: "b" }), "CanSat")).toBe("CanSat");
    expect(autoDesignName("Mi caja", UNTITLED, [], "CanSat")).toBeNull();
    expect(autoDesignName("Diseño sin título 24", UNTITLED, [can], "CanSat")).toBeNull();
    expect(sizesText(300, 200.04, 1.25)).toBe("300 × 200 × 1.3");
  });
});

describe("tutoriales y textos", () => {
  // Se hacen con teclado, ratón o fuera del programa: no tienen un botón que señalar.
  const WITHOUT = ["keychain/multi", "stand/rotate", "organizer/measure", "organizer/lock", "cansat/rules"];
  it("cada paso señala un botón o es de los que no lo tienen", () => {
    for (const language of ["es", "en"] as const) {
      const missing = academyText(language).projects.flatMap((project) => project.steps.map((step) => `${project.id}/${step.id}`))
        .filter((id) => !stepTargets(...(id.split("/") as [string, string])).length);
      expect(missing.sort()).toEqual([...WITHOUT].sort());
    }
  });
  it("las herramientas señaladas existen", () => {
    for (const project of academyText("es").projects) for (const step of project.steps) for (const target of stepTargets(project.id, step.id)) {
      if (typeof target !== "string") expect(MESSAGES_EN[target.tool], target.tool).toBeTruthy();
    }
  });
  it("las dos guías no se llaman igual y los avisos son cortos", () => {
    for (const language of ["es", "en"] as const) {
      expect(ownBrandText(language, "guide.title", "x", true)).not.toBe(quickGuideText(language).title);
      for (const key of ["line", "changed", "chooseFolder", "overdue", "urgentDays", "urgentNever", "urgentNeverOne"]) {
        const text = ownBrandText(language, `storageNotice.${key}`, "x", true);
        expect(text.length).toBeGreaterThan(20);
        expect(text.length).toBeLessThan(105);
      }
    }
  });
});
