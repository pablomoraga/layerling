/** [mis-mejoras] Lo que dice una cota al pasar por encima: que se puede escribir en ella. */
import { getLanguage } from "@/lib/i18n";

export const dimensionHint = () =>
  getLanguage() === "es" ? "Haz clic o doble clic, escribe la medida y pulsa Intro. Tab pasa a la siguiente." : "Click or double-click, type the size and press Enter. Tab goes to the next one.";
