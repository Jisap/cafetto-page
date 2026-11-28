import { useEffect, useLayoutEffect } from "react";

/**
 * Hook que selecciona dinámicamente entre `useLayoutEffect` y `useEffect`
 * dependiendo de si el código se ejecuta en el cliente o en el servidor.
 *
 * @description
 * En React, `useLayoutEffect` se ejecuta de forma síncrona justo después de
 * que el DOM ha sido mutado pero antes de que el navegador pinte en pantalla.
 * Esto lo hace ideal para tareas que necesitan leer/escribir el layout antes
 * de que el usuario vea nada (animaciones con GSAP, mediciones de elementos,
 * evitar parpadeos visuales, etc.).
 *
 * Sin embargo, React lanza un warning en SSR (Next.js, Remix, etc.) porque
 * `useLayoutEffect` no tiene sentido en el servidor —no hay DOM que medir—.
 * Este hook resuelve ese problema: usa `useLayoutEffect` en el cliente y
 * cae a `useEffect` en el servidor, manteniendo el comportamiento óptimo
 * en cada entorno sin generar warnings de hidratación.
 *
 * @example
 * // Uso típico con GSAP u otra librería de animación
 * import { useRef } from "react";
 * import { gsap } from "gsap";
 * import { useIsomorphicLayoutEffect } from "./hooks";
 *
 * function AnimatedBox() {
 *   const ref = useRef<HTMLDivElement>(null);
 *
 *   useIsomorphicLayoutEffect(() => {
 *     if (!ref.current) return;
 *     gsap.fromTo(ref.current, { opacity: 0 }, { opacity: 1, duration: 1 });
 *   }, []);
 *
 *   return <div ref={ref}>Hola</div>;
 * }
 *
 * @remarks
 * - Si NO estás usando SSR, puedes usar `useLayoutEffect` directamente.
 * - Este hook solo es necesario cuando el mismo código corre en servidor
 *   y cliente (Next.js, Remix, Astro con hidratación, etc.).
 * - La detección se basa en `typeof window !== "undefined"`, que es la forma
 *   estándar de distinguir cliente vs servidor en JS.
 */
export const useIsomorphicLayoutEffect =
  // `window` solo existe en el navegador. En Node (servidor) es `undefined`,
  // por lo que caemos a `useEffect` para evitar el warning de SSR de React.
  typeof window !== "undefined" ? useLayoutEffect : useEffect;