"use client";

import { motion, useScroll, useSpring } from "motion/react";

/**
 * Barra superior de progreso de lectura/scroll.
 *
 * @description
 * Este componente crea una barra de progreso fija en la parte superior de la pantalla
 * que indica cuánto ha scrolledo el usuario en la página.
 * 
 * ARQUITECTURA DE RENDIMIENTO:
 * En lugar de animar la propiedad `width` (que fuerza al navegador a recalcular 
 * el layout en cada frame, causando "layout thrashing"), animamos `scaleX`.
 * `scaleX` es una propiedad de "composición" (composited property) que el navegador 
 * puede procesar exclusivamente en la GPU, garantizando 60/120 FPS sin bloquear 
 * el hilo principal de JavaScript.
 */
export function ScrollProgressBar() {
  // ============================================================
  // PASO 1: Obtener el progreso del scroll (0 a 1)
  // ============================================================
  // useScroll() sin argumentos escucha el scroll de la ventana (window) por defecto.
  // Devuelve scrollYProgress, un MotionValue que va de 0 (arriba del todo) 
  // a 1 (abajo del todo). 
  // ¡Importante! Al ser un MotionValue, NO provoca re-renders de React.
  const { scrollYProgress } = useScroll();

  // ============================================================
  // PASO 2: Suavizar el movimiento con física (Springs)
  // ============================================================
  // El scroll del usuario puede ser brusco (saltos de rueda del ratón, 
  // barras de desplazamiento arrastradas). Si usáramos scrollYProgress 
  // directamente, la barra se vería entrecortada o "nerviosa".
  // 
  // useSpring actúa como un amortiguador, suavizando los cambios bruscos 
  // y dando una sensación de peso e inercia premium.
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,  // Rigidez: Qué tan rápido reacciona el resorte al cambio. 
    // 180 es lo suficientemente alto para ser responsivo, pero no instantáneo.
    damping: 28,     // Amortiguación: Qué tan rápido se detiene el movimiento. 
    // 28 evita que la barra "rebote" o se pase de largo.
    restDelta: 0.001 // Precisión: El umbral en el que el spring se considera "en reposo".
    // Un valor bajo asegura que la barra llegue exactamente al 100% 
    // sin detenerse prematuramente en 0.99.
  });

  return (
    // ============================================================
    // PRESENTACIÓN: El elemento visual
    // ============================================================
    <motion.div
      // aria-hidden="true": Oculta la barra a los lectores de pantalla.
      // Es un elemento puramente decorativo/de orientación visual, 
      // no aporta información semántica crítica para la accesibilidad.
      aria-hidden="true"

      // Aplicamos el valor suavizado directamente al transform del DOM.
      style={{ scaleX }}

      /**
       * DESGLOSE DE CLASSES TAILWIND:
       * 
       * - pointer-events-none: CRUCIAL. Evita que esta barra bloquee clicks, 
       *   hovers o selecciones de texto en los elementos que estén debajo de ella 
       *   (como un menú de navegación fijo).
       * 
       * - fixed inset-x-0 top-0: La fija en la parte superior, ocupando todo el 
       *   ancho de la pantalla, independientemente del scroll.
       * 
       * - z-50: Asegura que esté por encima de casi todo el contenido de la página.
       * 
       * - h-[2px]: Altura sutil y elegante. No distrae, pero es visible.
       * 
       * - origin-left: ABSOLUTAMENTE NECESARIO. Por defecto, el origen de la 
       *   transformación en CSS es el centro (50%). Si no pusiéramos esto, la 
       *   barra crecería desde el centro hacia ambos lados. Con `origin-left` 
       *   (transform-origin: left), crece de izquierda a derecha, que es la 
       *   convención universal de una barra de progreso.
       * 
       * - bg-caramel: El color de la barra (asegúrate de tenerlo en tu tailwind.config).
       */
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-caramel"
    />
  );
}
