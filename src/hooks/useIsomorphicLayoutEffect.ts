import { useEffect, useLayoutEffect } from "react";

/**
 * Ejecuta `useLayoutEffect` en el cliente (antes del paint, ideal para GSAP
 * y evitar flashes visuales) y `useEffect` en el servidor (SSR en Next.js)
 * para evitar warnings de hidratación.
 */
export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;
