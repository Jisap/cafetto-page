"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

gsap.registerPlugin(ScrollTrigger);

interface ImageRevealProps {
  /** Contenido a revelar (usualmente una imagen, video o gradient). */
  children: ReactNode;
  /** Clases de Tailwind CSS adicionales para personalizar el contenedor. */
  className?: string;
  /** 
   * Dirección desde la cual se "abre la cortina". 
   * Por defecto, la imagen se revela desde abajo hacia arriba ("up").
   */
  direction?: "up" | "down" | "left" | "right";
}

/**
 * CONFIGURACIÓN DE LA "CORTINA" INICIAL (clip-path: inset)
 * 
 * La sintaxis de inset() es: inset(top right bottom left)
 * Cada valor representa cuánto se "recorta" desde ese lado.
 * 
 * Para crear el efecto de revelación, empezamos con un lado al 100% 
 * (totalmente oculto) y animamos hacia 0% (totalmente visible).
 * 
 * DIAGRAMA VISUAL:
 * 
 * direction="up"    → La cortina baja desde arriba:  inset(100% 0% 0% 0%)
 *                     (100% recortado desde el top, el resto visible)
 * 
 * direction="down"  → La cortina sube desde abajo:   inset(0% 0% 100% 0%)
 *                     (100% recortado desde el bottom)
 * 
 * direction="left"  → La cortina viene desde la derecha: inset(0% 100% 0% 0%)
 *                     (100% recortado desde el right)
 * 
 * direction="right" → La cortina viene desde la izquierda: inset(0% 0% 0% 100%)
 *                     (100% recortado desde el left)
 */
const CLIP_FROM: Record<NonNullable<ImageRevealProps["direction"]>, string> = {
  up: "inset(100% 0% 0% 0%)",
  down: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
};

/**
 * Componente de Revelación Editorial con efecto cinematográfico.
 * 
 * @description
 * TÉCNICA DE DOBLE CAPA:
 * 1. Contenedor exterior (containerRef): Actúa como una "máscara" con clip-path.
 *    Empieza totalmente oculto (inset al 100% en un lado) y se revela progresivamente.
 * 
 * 2. Contenido interior (mediaRef): Mientras la máscara se abre, el contenido hace 
 *    un zoom-out suave (de 1.18 a 1). Esto evita que se vea "vacío" durante la 
 *    revelación y crea un efecto de profundidad cinematográfico (estilo Ken Burns).
 * 
 * COREOGRAFÍA DEL TIMELINE:
 * Ambas animaciones inician al mismo tiempo (posición "<"), pero tienen duraciones 
 * ligeramente diferentes (1.1s vs 1.3s) para que el zoom-out termine un poco después 
 * que la cortina, creando una sensación de "asentamiento" natural.
 */
export function ImageReveal({
  children,
  className = "",
  direction = "up",
}: ImageRevealProps) {
  // Contenedor exterior: actúa como máscara con clip-path
  const containerRef = useRef<HTMLDivElement>(null);

  // Contenedor interior: contiene el contenido real (imagen/video) y hace el zoom
  const mediaRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    // ACCESIBILIDAD: Respetamos las preferencias de movimiento del usuario
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    // GSAP CONTEXT: Agrupa animaciones para cleanup automático al desmontar
    const ctx = gsap.context(() => {
      // TIMELINE: Secuencia de animaciones coordinadas con ScrollTrigger
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current, // Elemento que activa la animación

          // start: "top 82%" significa:
          // - "top": El borde superior del trigger (containerRef)
          // - "82%": El 82% del viewport desde arriba
          // En resumen: La animación se dispara cuando el elemento está a punto 
          // de entrar desde abajo (cuando su top cruza el 82% de la pantalla).
          // El valor 82% da un poco de "margen" para que la animación empiece 
          // antes de que el elemento esté completamente visible.
          start: "top 82%",

          // once: true → Solo se ejecuta UNA VEZ.
          // Si el usuario hace scroll hacia arriba y vuelve a bajar, 
          // la animación NO se repite. Esto es típico en efectos de revelación.
          once: true,
        },
      });

      // ANIMACIÓN 1: La "cortina" se abre (clip-path)
      tl.fromTo(
        containerRef.current,
        // ESTADO INICIAL: La máscara está cerrada (100% de inset en un lado)
        { clipPath: CLIP_FROM[direction] },
        // ESTADO FINAL: La máscara está completamente abierta (0% en todos los lados)
        {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 1.1,        // 1.1 segundos para abrir la cortina
          ease: "power4.out",   // Easing agresivo al inicio, suave al final.
          // Hace que la cortina "arranque" rápido y se asiente suavemente.
        }
      )
        // ANIMACIÓN 2: Zoom-out del contenido interno
        .fromTo(
          mediaRef.current,
          // ESTADO INICIAL: El contenido está zoomed-in al 118%
          { scale: 1.18 },
          // ESTADO FINAL: El contenido vuelve a su tamaño natural (100%)
          {
            scale: 1,
            duration: 1.3,        // 1.3 segundos (0.2s más lento que la cortina)
            ease: "power3.out",   // Easing similar pero ligeramente más suave
          },
          // POSICIÓN "<": Significa "iniciar al mismo tiempo que la animación anterior".
          // Ambas animaciones (cortina y zoom) comienzan simultáneamente,
          // pero terminan en momentos ligeramente diferentes para crear la coreografía.
          "<"
        );
    }, containerRef);

    // Cleanup: Destruye el contexto de GSAP al desmontar el componente
    return () => ctx.revert();
  }, [direction]); // Dependencia: Si cambia la dirección, recreamos la animación

  return (
    // Contenedor exterior: 
    // - 'overflow-hidden': Fallback de seguridad. Aunque clip-path ya oculta el contenido,
    //   overflow-hidden asegura que nada se salga de los límites del contenedor.
    // - Es la "máscara" que controla qué parte del contenido es visible.
    <div ref={containerRef} className={`overflow-hidden ${className}`}>

      {/* 
        Contenedor interior:
        - 'h-full w-full': Ocupa todo el espacio del contenedor exterior.
        - 'will-change-transform': Pista al navegador para promover este elemento 
          a una capa independiente en la GPU, optimizando la animación de scale.
        - Contiene el contenido real (imagen/video) y aplica el zoom-out.
      */}
      <div ref={mediaRef} className="h-full w-full will-change-transform">
        {children}
      </div>
    </div>
  );
}