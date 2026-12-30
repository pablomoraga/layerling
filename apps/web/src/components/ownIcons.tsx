/**
 * [mis-mejoras] Los dibujos propios de los botones más usados. Significan lo mismo que los de layerling, para que
 * quien venga de allí los reconozca. La línea toma el color del botón y el relleno el azul del tema (ownButtons.css).
 */
import type { ReactNode, SVGProps } from "react";

type OwnIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

function OwnIcon({ className, children, size, ...props }: OwnIconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
      {...(size === undefined ? {} : { width: size, height: size })}
      {...props}
      strokeWidth={2.6}
      className={["toolbar-vector-art-icon", "own-icon", className].filter(Boolean).join(" ")}
    >
      {children}
    </svg>
  );
}

/** Cubo con las tres caras en tres tonos: formas. */
export const OwnShapesIcon = (props: OwnIconProps) => (
  <OwnIcon {...props}>
    <path className="own-light" d="M24 6l16 8.5-16 8.5-16-8.500z" /><path className="own-mid" d="M8 14.500L24 23v19L8 33.500z" /><path className="own-deep" d="M40 14.500L24 23v19l16-8.500z" />
    <path d="M24 6l16 8.500v19L24 42 8 33.500v-19zM8 14.500L24 23l16-8.500M24 23v19" />
  </OwnIcon>
);
/** Cuadrado y círculo dentro de un marco: agrupar. */
export const OwnGroupIcon = (props: OwnIconProps) => (
  <OwnIcon {...props}>
    <path d="M6 13V9a3 3 0 0 1 3-3h4M35 6h4a3 3 0 0 1 3 3v4M42 35v4a3 3 0 0 1-3 3h-4M13 42H9a3 3 0 0 1-3-3v-4" />
    <rect className="own-mid" x="12" y="12" width="16" height="16" rx="2" /><rect x="12" y="12" width="16" height="16" rx="2" />
    <circle className="own-light" cx="28" cy="28" r="8.5" /><circle cx="28" cy="28" r="8.5" />
  </OwnIcon>
);
/** Las mismas piezas, separadas: desagrupar. */
export const OwnUngroupIcon = (props: OwnIconProps) => (
  <OwnIcon {...props}>
    <rect className="own-mid" x="6" y="6" width="17" height="17" rx="2" /><rect x="6" y="6" width="17" height="17" rx="2" />
    <circle className="own-light" cx="33" cy="33" r="9" /><circle cx="33" cy="33" r="9" /><path d="M31 17l7-7M32 10h6v6M17 31l-7 7M10 32v6h6" />
  </OwnIcon>
);
/** Pieza que sale con la flecha: exportar. */
export const OwnExportIcon = (props: OwnIconProps) => (
  <OwnIcon {...props}>
    <path className="own-light" d="M19 17l12 6.5-12 6.5-12-6.500z" /><path className="own-mid" d="M7 23.500L19 30v13L7 36.500z" /><path className="own-deep" d="M31 23.500L19 30v13l12-6.500z" />
    <path d="M19 17l12 6.500v13L19 43 7 36.500v-13zM7 23.500L19 30l12-6.500M19 30v13" /><path d="M31 17L43 5M35 5h8v8" />
  </OwnIcon>
);
/** Impresora 3D con una pieza y la marca de comprobado. */
export const OwnPrintCheckIcon = (props: OwnIconProps) => (
  <OwnIcon {...props}>
    <path d="M27 42H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h32a2 2 0 0 1 2 2v18M6 13h36" /><path className="own-deep" d="M19 13h10v5l-5 5-5-5z" /><path d="M19 13h10v5l-5 5-5-5z" />
    <path className="own-mid" d="M14 28h15v8H14z" /><path d="M29 28H14v8h12M11 36h16" /><path className="own-tick" d="M31 37l5 5 9-11" />
  </OwnIcon>
);
/** Regla con sus marcas: medir. */
export const OwnMeasureIcon = (props: OwnIconProps) => (
  <OwnIcon {...props}>
    <rect className="own-mid" x="4" y="21" width="40" height="17" rx="2.5" /><rect x="4" y="21" width="40" height="17" rx="2.5" />
    <path d="M12 21v6M20 21v9M28 21v6M36 21v9M5 12h38M9 8l-4 4 4 4M39 8l4 4-4 4" />
  </OwnIcon>
);
