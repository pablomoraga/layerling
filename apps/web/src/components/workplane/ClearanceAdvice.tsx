"use client";

/** [mis-mejoras] Bajo una holgura: el material y, si es pequeña para él, qué puede pasar. */
import { PRINT_MATERIALS, choosePrintMaterial, useClearanceAdvice, type ClearanceUse, type PrintMaterial } from "@/lib/clearanceAdvice";
import { numberLocale } from "@/lib/i18n";
import { useLanguage } from "@/lib/useLanguage";

const ES = {
  material: "Material", small: "Pequeña para {material}: prueba con {least} mm o más.", smallMeasured: "Menor que la que mediste con la prueba de ajuste ({least} mm).",
  fit: "Puede que las piezas no entren.", turn: "La tapa puede atascarse al girar.", thread: "Riesgo de que la rosca se atasque.", hinge: "Riesgo de que la bisagra salga pegada.",
};
const EN: typeof ES = {
  material: "Material", small: "Small for {material}: try {least} mm or more.", smallMeasured: "Less than you measured with the fit test ({least} mm).",
  fit: "The parts may not go in.", turn: "The lid may jam as it turns.", thread: "The thread may jam.", hinge: "The hinge may come out fused.",
};

/** `always`: el material se ve también sin aviso. */
export function ClearanceAdvice({ use, value, always = false }: { use: ClearanceUse | null; value: number; always?: boolean }) {
  const text = useLanguage() === "es" ? ES : EN;
  const { material, least, measured, small } = useClearanceAdvice(use, value);
  if (!use || (!small && !always)) return null;
  const shown = least.toLocaleString(numberLocale(), { maximumFractionDigits: 3 });
  return (
    <div className="clearance-advice" data-testid="clearance-advice">
      {measured ? null : (
        <label>
          {text.material}
          <select value={material} onChange={(event) => choosePrintMaterial(event.currentTarget.value as PrintMaterial)}>
            {PRINT_MATERIALS.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
          </select>
        </label>
      )}
      {small ? <p className="property-hint property-warning" role="status">{(measured ? text.smallMeasured : text.small).replace("{material}", material).replace("{least}", shown)} {text[use]}</p> : null}
    </div>
  );
}
