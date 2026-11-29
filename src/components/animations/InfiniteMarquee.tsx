"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

// Registramos el plugin para que GSAP pueda escuchar eventos de scroll
gsap.registerPlugin(ScrollTrigger);

interface InfiniteMarqueeProps {
  /** Lista de textos a mostrar. Si no se pasa, usa los valores por defecto. */
  items?: string[];
  /** Clases de Tailwind CSS adicionales para personalizar el contenedor exterior. */
  className?: string;
}

const DEFAULT_ITEMS = [
  "Tostado Artesanal",
  "Origen Único",
  "Extracción Lenta",
  "Comercio Directo",
  "Cosecha 2026",
];

/**
 * Componente Marquee Infinito con física de scroll reactiva.
 * 
 * @description
 * LOGICA DEL BUCLE INFINITO:
 * 1. Renderizamos el contenido DOS veces (Grupo A y Grupo B) uno al lado del otro.
 * 2. Animamos el contenedor (track) hacia la izquierda hasta un xPercent: -50.
 * 3. Al llegar al -50%, el Grupo B ocupa exactamente la misma posición visual 
 *    que tenía el Grupo A al inicio (0%).
 * 4. GSAP reinicia instantáneamente la animación a 0%. Como los píxeles son 
 *    idénticos, el ojo humano no percibe el salto, creando la ilusión de infinito.
 */
export function InfiniteMarquee({
  items = DEFAULT_ITEMS,
  className = "",
}: InfiniteMarqueeProps) {
  // Referencia al contenedor exterior (para scoping de GSAP y límites de scroll)
  const containerRef = useRef<HTMLDivElement>(null);

  // Referencia a la pista interior que contiene los elementos duplicados y será la que se mueva
  const trackRef = useRef<HTMLDivElement>(null);

  // Usamos useIsomorphicLayoutEffect en lugar de useEffect para evitar 
  // parpadeos (FOUC) o errores de hidratación en Next.js. Esto asegura que 
  // GSAP mida el DOM solo después de que el cliente haya pintado la primera vez.
  useIsomorphicLayoutEffect(() => {
    // 1. ACCESIBILIDAD (a11y): Respetamos las preferencias del sistema operativo.
    // Si el usuario pide "reducir movimiento", cancelamos toda la animación.
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    // 2. GSAP CONTEXT: Agrupa todas las animaciones y selectores dentro de 'containerRef'.
    // Esto es crucial para el cleanup: ctx.revert() limpiará todo al desmontar el componente,
    // evitando memory leaks y animaciones "fantasma" en navegaciones SPA.
    const ctx = gsap.context(() => {
      const track = trackRef.current;
      if (!track) return;

      // 3. ANIMACIÓN BASE (El motor del bucle):
      const tween = gsap.to(track, {
        xPercent: -50, // Mueve la pista exactamente la mitad de su ancho total (un grupo completo).
        repeat: -1,    // -1 significa repetición infinita.
        duration: 24,  // Tarda 24 segundos en completar un ciclo a velocidad normal.
        ease: "none",  // 'none' es OBLIGATORIO aquí. Cualquier easing (suavizado) crearía 
        // un "tirón" visible al reiniciarse el bucle en el 0%.
      });

      // 4. SCROLL TRIGGER (La física reactiva):
      // No animamos propiedades CSS directamente con el scroll, sino que manipulamos 
      // el 'timeScale' (velocidad de reproducción) de la animación base ('tween').
      ScrollTrigger.create({
        trigger: containerRef.current,
        onUpdate: (self) => {
          // self.direction: 1 si baja, -1 si sube.
          const direction = self.direction === -1 ? -1 : 1;

          // self.getVelocity(): Devuelve píxeles por segundo. 
          // Dividimos entre 800 para normalizar el valor a una escala manejable.
          // Sumamos 1 para que la velocidad mínima sea 1x (la velocidad base).
          const rawBoost = 1 + Math.abs(self.getVelocity()) / 800;

          // clamp(1, 4) asegura que la aceleración nunca sea menor a 1x ni mayor a 4x,
          // evitando que la animación se vuelva caótica o se detenga por completo.
          const clampBoost = gsap.utils.clamp(1, 4);
          const boost = clampBoost(rawBoost);

          // A. FASE DE ACELERACIÓN: Cuando el usuario hace scroll, aplicamos el boost.
          gsap.to(tween, {
            timeScale: direction * boost, // Invierte la dirección si sube, acelera según el boost.
            duration: 0.3,                // La aceleración es rápida (0.3s) para que se sienta responsiva.
            ease: "power2.out",
            overwrite: "auto",            // Sobrescribe cualquier tween anterior en el mismo objeto para evitar conflictos.

            // B. FASE DE DESACELERACIÓN (Inercia):
            // Cuando el usuario DEJA de hacer scroll, esta función se dispara.
            onComplete: () => {
              gsap.to(tween, {
                timeScale: direction,     // Volvemos suavemente a la velocidad base (1x o -1x).
                duration: 0.6,            // La desaceleración es más lenta (0.6s) para crear un efecto de "inercia" o resorte.
                ease: "power2.out",
              });
            },
          });
        },
      });
    }, containerRef);

    // Cleanup: Al desmontar el componente, revertimos todo el contexto de GSAP.
    return () => ctx.revert();
  }, []); // Array vacío: solo se ejecuta una vez al montar.

  /**
   * Función auxiliar para renderizar un grupo de elementos.
   * El 'prefix' (ej. "a" o "b") garantiza que las keys de React sean únicas 
   * entre el Grupo A y el Grupo B, evitando advertencias en consola.
   */
  const renderTrack = (prefix: string) =>
    items.map((item, i) => (
      <span key={`${prefix}-${i}`} className="flex items-center gap-8">
        <span className="font-serif text-4xl italic tracking-tight md:text-6xl">
          {item}
        </span>
        {/* Separador visual decorativo */}
        <span className="h-2 w-2 rounded-full bg-caramel" aria-hidden="true" />
      </span>
    ));

  return (
    // Contenedor exterior: oculta lo que se sale de los límites (overflow-hidden)
    <div
      ref={containerRef}
      className={`overflow-hidden border-y border-espresso/10 py-8 select-none ${className}`}
    >
      {/* 
        Pista interior: 
        - 'w-max': Fuerza al contenedor a extenderse horizontalmente para alojar A + B sin saltos de línea.
        - 'will-change-transform': Pista al navegador para promover este elemento a una capa independiente 
          en la GPU, garantizando animaciones a 60/120 FPS sin repintados costosos del DOM.
      */}
      <div
        ref={trackRef}
        className="flex w-max items-center gap-8 will-change-transform"
      >
        {/* GRUPO A: Primera instancia de los elementos */}
        {renderTrack("a")}
        {/* GRUPO B: Segunda instancia idéntica. Es el "espejo" que permite el bucle infinito sin saltos visuales. */}
        {renderTrack("b")}
      </div>
    </div>
  );
}