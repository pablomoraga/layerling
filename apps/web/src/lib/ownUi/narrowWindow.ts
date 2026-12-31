/** [mis-mejoras] En una ventana estrecha los paneles empiezan plegados y solo se abre uno a la vez, para ver la pieza. */
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

export const NARROW_WIDTH = 900;
export const isNarrowWindow = () => typeof window !== "undefined" && window.innerWidth < NARROW_WIDTH;

type Panel = "properties" | "history";
const OPENED = "trazocube:narrow-panel-opened";

/** Avisa al pasar de ancho a estrecho o al revés, y cuando en estrecho se abre el otro panel. */
export function useNarrowPanel(panel: Panel, open: boolean, onWidth: (narrow: boolean) => void, onOther: () => void) {
  const calls = useRef({ onWidth, onOther });
  calls.current = { onWidth, onOther };
  useEffect(() => {
    let was = isNarrowWindow();
    const onResize = () => {
      const now = isNarrowWindow();
      if (now === was) return;
      was = now;
      calls.current.onWidth(now);
    };
    const onOpened = (event: Event) => {
      if ((event as CustomEvent<Panel>).detail !== panel) calls.current.onOther();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener(OPENED, onOpened);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener(OPENED, onOpened);
    };
  }, [panel]);
  useEffect(() => {
    if (open && isNarrowWindow()) window.dispatchEvent(new CustomEvent<Panel>(OPENED, { detail: panel }));
  }, [open, panel]);
}

/** Lo último que se eligió en la ventana estrecha: al pasar de una pieza a otra el panel sigue igual. */
let foldedWhenNarrow = true;

/** El plegado de las propiedades: en ancho, como siempre; en estrecho, plegadas hasta que se desplieguen a mano. */
export function useNarrowFold(): [boolean, Dispatch<SetStateAction<boolean>>] {
  const [folded, setFolded] = useState(() => isNarrowWindow() && foldedWhenNarrow);
  useNarrowPanel("properties", !folded, (narrow) => setFolded(narrow && foldedWhenNarrow), () => setFolded(true));
  useEffect(() => {
    if (isNarrowWindow()) foldedWhenNarrow = folded;
  }, [folded]);
  return [folded, setFolded];
}
