"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

/**
 * Cursor personalizado contextual de alto rendimiento.
 *
 * @description
 * ARQUITECTURA DE RENDIMIENTO:
 * En lugar de usar `useState` para las coordenadas X/Y (lo que causaría un 
 * re-render de React en cada píxel de movimiento del mouse, ~60-120 veces/segundo),
 * este componente utiliza `gsap.quickTo`. 
 * 
 * `quickTo` es una función optimizada de GSAP que muta directamente las propiedades 
 * del DOM (transform: translate) en el hilo de animación, evitando por completo 
 * el ciclo de render de React y garantizando 60 FPS fluidos.
 * 
 * ARQUITECTURA DE EVENTOS:
 * Usa "Delegación de Eventos" a nivel de `document`. En lugar de adjuntar 
 * listeners a cientos de botones o enlaces individuales, escucha los eventos 
 * `mouseover` y `mouseout` en el documento y usa `.closest("[data-cursor]")` 
 * para encontrar el elemento objetivo. Esto es mucho más eficiente en memoria.
 */
export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  // Estado solo para cambios discretos (aparición/desaparición y texto), 
  // NO para las coordenadas X/Y en tiempo real.
  // `label` se rellena automáticamente desde el atributo HTML `data-cursor="..."`
  // de cualquier elemento bajo el ratón (ej. <article data-cursor="Ver">).
  const [label, setLabel] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // 1. DETECCIÓN DE ENTORNO: Desactivar en dispositivos que no lo necesitan
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    // (pointer: coarse) detecta pantallas táctiles (dedos). 
    // No tiene sentido mostrar un cursor personalizado si no hay mouse.
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    if (prefersReducedMotion || isTouch) return;

    const el = cursorRef.current;
    if (!el) return;

    // 2. GSAP QUICKTO: La magia del rendimiento
    // Crea funciones altamente optimizadas para actualizar 'x' e 'y'.
    // duration: 0.22 crea un ligero "retraso" (lag) que hace que el cursor 
    // se sienta orgánico y con peso, en lugar de estar pegado robóticamente al mouse.
    const xTo = gsap.quickTo(el, "x", { duration: 0.22, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.22, ease: "power3.out" });

    // 3. SEGUIMIENTO DEL MOUSE
    const handleMouseMove = (e: MouseEvent) => {
      // Mostramos el cursor la primera vez que el mouse se mueve en la ventana
      setIsVisible(true);
      // Actualizamos las coordenadas directamente en el DOM (0 re-renders de React)
      xTo(e.clientX);
      yTo(e.clientY);
    };

    // 4. DELEGACIÓN DE EVENTOS: Detectar elementos con [data-cursor]
    // Patrón: en lugar de pasar props o callbacks por toda la app, cualquier
    // componente puede declarar `data-cursor="Texto"` en su JSX (por ejemplo
    // `data-cursor="Explorar"` en OrigenesSection o `data-cursor="Ver"` en CartaSection).
    // Al pasar por encima, `.closest("[data-cursor]")` sube por el DOM aunque el
    // puntero esté sobre un hijo (un <h3> o <p>), lee el valor y expande el cursor.
    const handleMouseOver = (e: MouseEvent) => {
      // .closest() busca hacia arriba en el árbol DOM desde el elemento hovered
      const target = (e.target as HTMLElement | null)?.closest("[data-cursor]");
      if (target) {
        // Si encontramos uno, leemos su atributo y actualizamos el estado (1 re-render)
        setLabel(target.getAttribute("data-cursor"));
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest("[data-cursor]");
      if (target) {
        // Al salir, limpiamos la etiqueta (1 re-render)
        setLabel(null);
      }
    };

    // 5. SALIDA DE LA VENTANA
    // Cuando el mouse sale del navegador, ocultamos el cursor para que no 
    // se quede "flotando" en el borde de la pantalla.
    const handleMouseLeaveWindow = () => setIsVisible(false);

    // Registramos los listeners
    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseover", handleMouseOver);
    document.addEventListener("mouseout", handleMouseOut);
    document.addEventListener("mouseleave", handleMouseLeaveWindow);

    // Cleanup: Es vital remover los listeners para evitar memory leaks
    // y comportamientos erráticos al navegar entre páginas (SPA).
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("mouseout", handleMouseOut);
      document.removeEventListener("mouseleave", handleMouseLeaveWindow);
    };
  }, []); // Array vacío: solo se configura una vez al montar

  return (
    <div
      ref={cursorRef}
      aria-hidden="true" // Oculto a lectores de pantalla (es puramente decorativo)

      /**
       * DESGLOSE DE CLASSES TAILWIND:
       * 
       * - pointer-events-none: CRUCIAL. El cursor no debe interceptar clicks.
       * 
       * - fixed left-0 top-0: Posicionamos el elemento en la esquina superior izquierda.
       *   Las coordenadas X/Y las manejará GSAP.
       * 
       * - -translate-x-1/2 -translate-y-1/2: Desplaza el elemento la mitad de su 
       *   propio ancho/alto hacia atrás. Esto asegura que el CENTRO del cursor 
       *   esté exactamente en las coordenadas del mouse, no su esquina superior izquierda.
       * 
       * - transition-[width,height,background-color,opacity] duration-300 ease-expo-out:
       *   Esta es la clave del "morphing". Cuando cambia la clase condicional de abajo,
       *   CSS interpola suavemente el tamaño y color. 'ease-expo-out' da ese efecto 
       *   elástico y premium al crecer/encogerse.
       */
      className={`pointer-events-none fixed left-0 top-0 z-50 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[width,height,background-color,opacity] duration-300 ease-expo-out ${isVisible ? "opacity-100" : "opacity-0"
        } ${label
          ? // ESTADO EXPANDIDO: Cuando hay una etiqueta
          "flex h-20 w-20 items-center justify-center bg-caramel text-crema shadow-lg"
          : // ESTADO BASE: El punto pequeño que sigue al mouse
          "h-3.5 w-3.5 bg-espresso/80 mix-blend-difference"
        }`}
    >
      {/* El texto solo se renderiza (o se hace visible) cuando hay una etiqueta */}
      {label && (
        <span className="font-mono text-[10px] uppercase tracking-widest">
          {label}
        </span>
      )}
    </div>
  );
}