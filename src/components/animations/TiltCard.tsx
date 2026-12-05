"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";

interface TiltCardProps {
  /** Contenido que se inclinará (imagen, texto, card completa). */
  children: ReactNode;
  /** Clases de Tailwind CSS adicionales para el contenedor exterior. */
  className?: string;
  /** 
   * Ángulo máximo de inclinación en grados.
   * Por defecto 8°, un valor sutil y elegante. Valores > 15° pueden verse exagerados.
   */
  maxTilt?: number;
}

/**
 * Tarjeta con efecto Tilt 3D interactivo al mover el ratón.
 * 
 * @description
 * ARQUITECTURA DE RENDIMIENTO (CRÍTICO):
 * 
 * En React, actualizar estado con `useState` en cada `mousemove` causaría
 * un re-render completo del componente 60 veces por segundo. Esto es costoso.
 * 
 * Motion resuelve esto con `MotionValue`: valores reactivos que viven FUERA
 * del ciclo de render de React. Se actualizan directamente en el hilo de
 * animación del navegador, sin provocar re-renders.
 * 
 * PIPELINE DE DATOS:
 * 
 * 1. mousemove → Calcula posición normalizada [-0.5, 0.5]
 * 2. useMotionValue → Almacena el valor crudo sin re-renderizar
 * 3. useSpring → Suaviza el movimiento (física de resorte)
 * 4. useTransform → Mapea [-0.5, 0.5] a grados de rotación [maxTilt, -maxTilt]
 * 5. motion.div → Aplica la rotación directamente al DOM vía transforms
 * 
 * TODO ESTO OCURRE SIN QUE REACT SE ENTERE.
 */
export function TiltCard({
  children,
  className = "",
  maxTilt = 8,
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [disabled, setDisabled] = useState(false);

  useEffect(() => {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isTouch || reduced) setDisabled(true);
  }, []);

  // ============================================================
  // PASO 1: MotionValues (Valores reactivos fuera de React)
  // ============================================================
  // Estos NO son estado de React. Son objetos que Motion actualiza
  // directamente en el hilo de animación. No causan re-renders.
  // Almacenan la posición NORMALIZADA del mouse:
  // - Centro de la tarjeta = 0
  // - Borde izquierdo/superior = -0.5
  // - Borde derecho/inferior = 0.5
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // ============================================================
  // PASO 2: Springs (Física de resorte para suavizar)
  // ============================================================
  // Sin springs, el tilt sería robótico y seguiría el mouse al instante.
  // Los springs añaden "inercia" y "rebote", creando un movimiento orgánico.
  // 
  // - stiffness: 260 → Qué tan "tenso" es el resorte (respuesta rápida)
  // - damping: 24 → Qué tan rápido se detiene el rebote (amortiguación)
  // 
  // Valores bajos de stiffness = movimiento lento y suave
  // Valores altos de damping = menos rebote
  const springX = useSpring(mouseX, { stiffness: 260, damping: 24 });
  const springY = useSpring(mouseY, { stiffness: 260, damping: 24 });

  // ============================================================
  // PASO 3: Transforms (Mapeo de dominio a rango)
  // ============================================================
  // Convierten la posición normalizada del mouse en grados de rotación.
  // 
  // ¡ATENCIÓN! Los ejes están INVERTIDOS intencionalmente:
  // - rotateX (inclinación hacia adelante/atrás) usa springY (movimiento vertical del mouse)
  // - rotateY (inclinación hacia los lados) usa springX (movimiento horizontal del mouse)
  // 
  // Esto es porque en CSS 3D:
  // - rotateX gira alrededor del eje horizontal → necesita el movimiento vertical del mouse
  // - rotateY gira alrededor del eje vertical → necesita el movimiento horizontal del mouse
  // 
  // Los rangos [maxTilt, -maxTilt] están invertidos para que el tilt
  // siga la dirección natural del mouse (como si empujaras la tarjeta).
  const rotateX = useTransform(springY, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-maxTilt, maxTilt]);

  // ============================================================
  // HANDLER: Movimiento del mouse
  // ============================================================
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    const el = cardRef.current;
    if (!el) return;

    // Obtenemos las dimensiones y posición de la tarjeta en el viewport
    const { left, top, width, height } = el.getBoundingClientRect();

    // NORMALIZACIÓN: Convertimos coordenadas absolutas del mouse a un rango [-0.5, 0.5]
    // 
    // Ejemplo: Si el mouse está en el centro de la tarjeta:
    // - (e.clientX - left) = width / 2
    // - (width / 2) / width = 0.5
    // - 0.5 - 0.5 = 0 (centro)
    // 
    // Si el mouse está en el borde izquierdo:
    // - (e.clientX - left) = 0
    // - 0 / width = 0
    // - 0 - 0.5 = -0.5 (borde izquierdo)
    const xPct = (e.clientX - left) / width - 0.5;
    const yPct = (e.clientY - top) / height - 0.5;

    // Actualizamos los MotionValues directamente (sin re-render de React)
    mouseX.set(xPct);
    mouseY.set(yPct);
  };

  // ============================================================
  // HANDLER: El mouse sale de la tarjeta
  // ============================================================
  const handleMouseLeave = () => {
    // Volvemos al centro (0, 0). El spring se encargará de animar
    // el retorno suavemente gracias a la física configurada arriba.
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    // ============================================================
    // CAPA 1: Contenedor con perspectiva 3D
    // ============================================================
    // 'perspective: 1000' es OBLIGATORIO para que el efecto 3D funcione.
    // Define la "distancia" entre el usuario y el elemento 3D.
    // 
    // - Valores bajos (500) = Efecto 3D muy exagerado/dramático
    // - Valores altos (2000) = Efecto 3D sutil/casi plano
    // - 1000 = Balance estándar para tarjetas
    // 
    // Sin perspectiva, rotateX/rotateY solo "aplastarían" el elemento,
    // no crearían la ilusión de profundidad.
    <div style={{ perspective: 1000 }} className={className}>

      {/* 
        ============================================================
        CAPA 2: Elemento que rota en 3D
        ============================================================
        - motion.div: Versión animada de div que acepta MotionValues
        - rotateX/rotateY: Aplicados directamente desde los transforms
        - transformStyle: "preserve-3d": Permite que los hijos también
          existan en el espacio 3D (importante si el contenido tiene
          elementos con translateZ o su propia perspectiva)
        - will-change-transform: Pista al navegador para promover a GPU
      */}
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className="h-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}