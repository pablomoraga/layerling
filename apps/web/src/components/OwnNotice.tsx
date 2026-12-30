import { SOURCE_CODE_URL } from "@/lib/appUpdate";
import { ORIGINAL_URL, ownNotice } from "@/lib/ownBrand";
import { useLanguage } from "@/lib/useLanguage";

/** [mis-mejoras] «Versión independiente basada en layerling», con los enlaces que pide su licencia. */
export function OwnNotice() {
  const text = ownNotice(useLanguage());
  return (
    <span data-testid="own-notice">
      {text.before}
      <a href={ORIGINAL_URL} target="_blank" rel="noreferrer">layerling</a>
      {text.after} <a href={SOURCE_CODE_URL} target="_blank" rel="noreferrer">{text.code}</a>
    </span>
  );
}
