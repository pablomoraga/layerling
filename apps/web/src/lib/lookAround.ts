/** [mis-mejoras] «Ver en 360°»: la vista da una vuelta completa alrededor de lo elegido y se queda como al empezar. */
export const LOOK_AROUND_EVENT = "trazocube:look-around";
/** Una vuelta en diez segundos. */
export const LOOK_AROUND_DEGREES_PER_SECOND = 36;

export const askLookAround = (ids: readonly string[]) => window.dispatchEvent(new CustomEvent(LOOK_AROUND_EVENT, { detail: [...ids] }));

/** Los grados que toca girar ahora y los que quedan: la vuelta es exacta aunque la pantalla vaya lenta. */
export function lookAroundStep(left: number, elapsedMs: number): { turn: number; left: number } {
  const turn = Math.min(left, (LOOK_AROUND_DEGREES_PER_SECOND * Math.min(Math.max(elapsedMs, 0), 100)) / 1000);
  return { turn, left: left - turn };
}
