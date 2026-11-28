"use client";

import { useCallback } from "react";
import { useLenis } from "@/components/animations/SmoothScrollProvider";

/**
 * Hook reutilizable para hacer scroll suave a cualquier target usando Lenis.
 *
 * @description
 * Abstrae la lógica de acceder al contexto de Lenis y ofrece una API sencilla
 * para navegar a secciones sin usar anchors nativos (que provocarían un salto
 * brusco e instantáneo, rompiendo la ilusión del smooth scroll).
 *
 * Estrategia de degradación progresiva:
 * - Si Lenis está activo → usa `lenis.scrollTo()` con la curva de easing configurada.
 * - Si Lenis no está disponible (prefers-reduced-motion, SSR, etc.) → fallback
 *   al scroll nativo con `behavior: "smooth"` del navegador.
 *
 * @param target - Selector CSS ("#carta"), elemento HTML o posición numérica en px.
 * @param offset  - Desplazamiento vertical en px (útil para compensar navbars fijas).
 *
 * @example
 * // En cualquier componente hijo de SmoothScrollProvider:
 * const scrollTo = useSmoothScrollTo();
 * <button onClick={() => scrollTo("#carta", -80)}>Ver carta</button>
 */
export function useSmoothScrollTo() {
  const lenis = useLenis();

  const scrollTo = useCallback(
    (target: string | HTMLElement | number, offset = 0) => {
      if (lenis) {
        // Scroll suave con la curva de easing y duración de Lenis
        lenis.scrollTo(target, { offset });
      } else if (typeof target === "string") {
        // Fallback: scroll nativo suave (disponible en todos los navegadores modernos)
        const el = document.querySelector(target);
        el?.scrollIntoView({ behavior: "smooth" });
      }
      // Si target es número y no hay Lenis, el scroll nativo no tiene fallback directo;
      // podría añadirse window.scrollTo({ top: target, behavior: "smooth" }) si se necesitara.
    },
    [lenis]
  );

  return scrollTo;
}
