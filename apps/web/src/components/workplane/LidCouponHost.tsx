"use client";

/** [mis-mejoras] Crea la pieza de prueba de la tapa cuando se pide desde el panel de la tapa o el buscador (Ctrl+K). */
import { useEffect, useRef } from "react";
import { LID_COUPON_EVENT, chosenLid, lidCoupon, lidCouponText } from "@/lib/lidCoupon";
import type { WorkplaneShape } from "@/types/layerling";

type Props = {
  shapes: readonly WorkplaneShape[];
  selectedIds: readonly string[];
  language: string;
  at: { x: number; z: number };
  onAdd: (shapes: WorkplaneShape[], message: string) => void;
  onNotice: (message: string) => void;
};

export function LidCouponHost(props: Props) {
  const latest = useRef(props);
  latest.current = props;
  useEffect(() => {
    let busy = false;
    const make = async () => {
      if (busy) return;
      const { shapes, selectedIds, language, at, onNotice } = latest.current;
      const text = lidCouponText(language);
      const chosen = chosenLid(shapes, selectedIds);
      if (!chosen) return onNotice(text.choose);
      busy = true;
      try {
        const made = await lidCoupon(chosen, shapes, at, language);
        if (made) latest.current.onAdd(made, text.done);
        else onNotice(text.failed);
      } catch {
        onNotice(text.failed);
      } finally {
        busy = false;
      }
    };
    const ask = () => void make();
    window.addEventListener(LID_COUPON_EVENT, ask);
    return () => window.removeEventListener(LID_COUPON_EVENT, ask);
  }, []);
  return null;
}
