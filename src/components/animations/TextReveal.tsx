"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

export interface TextRevealProps {
  /** El texto completo que se va a animar palabra por palabra */
  text: string;
  /** Clases de Tailwind CSS adicionales para el contenedor principal */
  className?: string;
  /** Retraso inicial antes de que comience la animación (en segundos) */
  delay?: number;
  /** Tiempo de espera entre el inicio de la animación de cada palabra (en segundos) */
  stagger?: number;
  /** Etiqueta HTML semántica a renderizar (polimorfismo) */
  as?: "h1" | "h2" | "h3" | "p" | "span";
}

/**
 * Componente de revelado tipográfico editorial palabra por palabra.
 *
 * @description
 * Divide el texto en palabras y aplica una animación de "máscara" (masking):
 * cada palabra está contenida en un span con `overflow-hidden`, y el span 
 * interior se desplaza desde `yPercent: 110` (fuera de la máscara, abajo) 
 * hasta `yPercent: 0` (su posición natural).
 * 
 * Características clave:
 * 1. **Técnica de Máscara**: El doble span es esencial. El exterior corta el 
 *    desbordamiento, el interior se mueve. Esto evita que el texto sea visible 
 *    antes de que la animación comience.
 * 2. **Rendimiento**: Usa `will-change-transform` y `yPercent` (en lugar de `y` 
 *    o `top`), lo que fuerza al navegador a usar la GPU y evita repaints costosos.
 * 3. **Accesibilidad**: El contenedor principal tiene un `aria-label` con el 
 *    texto completo. Sin esto, los lectores de pantalla leerían cada palabra 
 *    de forma fragmentada y con pausas antinaturales.
 * 4. **SSR Safe & Cleanup**: Usa `useIsomorphicLayoutEffect` y `gsap.context` 
 *    para garantizar compatibilidad con Next.js y React Strict Mode.
 *
 * @example
 * <TextReveal 
 *   as="h1" 
 *   text="Specialty Coffee Lab" 
 *   stagger={0.05} 
 *   className="text-4xl font-bold" 
 * />
 */
export function TextReveal({
  text,
  className = "",
  delay = 0,
  stagger = 0.045,
  as: Tag = "p",
}: TextRevealProps) {
  // Ref polimórfico: se asignará a h1, h2, p, etc., según la prop 'as'
  const containerRef = useRef<HTMLElement>(null);

  useIsomorphicLayoutEffect(() => {
    // 1. Accesibilidad: Respetar preferencia de movimiento reducido
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    // 2. GSAP Context para aislamiento y limpieza segura
    const ctx = gsap.context(() => {
      // Seleccionamos solo los elementos internos marcados con data-word
      const words = containerRef.current?.querySelectorAll("[data-word]");
      if (!words?.length) return;

      // Animación de revelado: sube desde abajo (110%) con opacidad 0
      gsap.fromTo(
        words,
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.85,
          stagger, // Aplica el retraso escalonado entre cada elemento del array 'words'
          delay,
          ease: "power4.out", // Desaceleración suave y elegante al final del movimiento
        }
      );
    }, containerRef);

    // Cleanup: revierte los estilos inline inyectados por GSAP al desmontar
    return () => ctx.revert();
  }, [delay, stagger]); // Dependencias: si cambian, la animación se reinicia limpiamente

  // Dividimos el texto en un array de palabras
  const words = text.split(" ");

  return (
    <Tag
      ref={containerRef as React.RefObject<never>}
      className={className}
      // CRÍTICO para accesibilidad: permite que los screen readers lean el texto
      // completo de forma fluida, ignorando la fragmentación de los spans internos.
      aria-label={text}
    >
      {words.map((word, index) => (
        // Span exterior: actúa como la "ventana" o máscara de recorte
        <span
          key={`${word}-${index}`}
          className="inline-block overflow-hidden align-bottom"

        >
          {/* 
            Span interior: es el elemento que realmente se anima.
            - `data-word`: marcador para que GSAP lo encuentre con querySelectorAll.
            - `inline-block`: necesario para que transformaciones (yPercent) funcionen.
            - `will-change-transform`: pista de rendimiento para el navegador (promueve a capa GPU).
          */}
          <span data-word className="inline-block will-change-transform">
            {word}
            {/* 
              \u00A0 es un "Non-Breaking Space" (espacio de no separación).
              Es CRÍTICO aquí: si usáramos un espacio normal (" "), el navegador 
              podría colapsarlo o causar saltos de línea inesperados entre elementos 
              inline-block. Esto preserva el espaciado visual exacto de una palabra.
            */}
            {index < words.length - 1 ? "\u00A0" : ""}
          </span>
        </span>
      ))}
    </Tag>
  );
}
