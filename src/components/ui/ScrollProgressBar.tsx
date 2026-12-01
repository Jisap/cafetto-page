"use client";

import { motion, useScroll, useSpring } from "motion/react";

/**
 * Barra superior de progreso de lectura/scroll.
 *
 * @description
 * Combina `useScroll()` (que expone `scrollYProgress` como un `MotionValue`
 * entre 0 y 1 sin provocar re-renders de React) con `useSpring()` para añadir
 * inercia elástica y suavizar saltos bruscos de rueda.
 * Se anima mediante `scaleX` (propiedad compositada en GPU).
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();     // controla el scroll de la página de 0 a 1
  const scaleX = useSpring(scrollYProgress, {  // suaviza el scroll mediante springs
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-caramel"
    />
  );
}
