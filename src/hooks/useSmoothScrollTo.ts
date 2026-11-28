"use client";

import { useCallback } from "react";
import { useLenis } from "@/components/animations/SmoothScrollProvider";

/**
 * Hook que devuelve un `scrollTo` suave usando Lenis.
 * Si Lenis no está disponible (prefers-reduced-motion, SSR), hace un
 * fallback al comportamiento nativo del navegador.
 *
 * @example
 * const scrollTo = useSmoothScrollTo();
 * <button onClick={() => scrollTo("#carta")}>Ver carta</button>
 */
export function useSmoothScrollTo() {
  const lenis = useLenis();

  const scrollTo = useCallback(
    (target: string | HTMLElement | number, offset = 0) => {
      if (lenis) {
        lenis.scrollTo(target, { offset });
      } else if (typeof target === "string") {
        // Fallback: scroll nativo suave
        const el = document.querySelector(target);
        el?.scrollIntoView({ behavior: "smooth" });
      }
    },
    [lenis]
  );

  return scrollTo;
}
