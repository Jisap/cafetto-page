"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

interface MagneticButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  strength?: number; // Fuerza de atracción magnética (0 a 1 recomendado)
}

/**
 * Botón magnético con relleno líquido al hacer hover.
 *
 * @description
 * Al mover el mouse sobre el botón, este se desplaza ligeramente hacia el cursor,
 * creando un efecto de "atracción magnética". El texto interior se mueve a una
 * velocidad diferente (parallax) para añadir profundidad.
 *
 * @performance
 * - Usa `gsap.quickTo` en lugar de `gsap.to`. Esto crea una función de interpolación
 *   reutilizable que actualiza el valor objetivo sin crear nuevas instancias de tween
 *   en cada evento `mousemove`, garantizando 60fps y evitando memory leaks.
 *
 * @a11y
 * - Detecta `prefers-reduced-motion` para desactivar la animación si el usuario lo solicita.
 * - Detecta `pointer: coarse` (dispositivos táctiles) para omitir el efecto, ya que
 *   el concepto de "hover magnético" no aplica y puede interferir con el scroll.
 */
export function MagneticButton({
  children,
  href,
  onClick,
  className = "",
  strength = 0.35,
}: MagneticButtonProps) {
  // Ref genérico para el contenedor del botón (puede ser <a> o <button>)
  const buttonRef = useRef<HTMLElement>(null);
  // Ref específico para el texto interior, para animarlo independientemente
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = buttonRef.current;
    const textEl = textRef.current;
    if (!el || !textEl) return;

    // Detección de preferencias del usuario y tipo de dispositivo
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    // Si el usuario prefiere menos movimiento o está en un dispositivo táctil,
    // salimos temprano. No registramos listeners ni animamos.
    if (prefersReducedMotion || isTouch) return;

    // gsap.quickTo crea una función optimizada para actualizar una propiedad
    // de forma fluida. Es mucho más eficiente que llamar a gsap.to() en cada mousemove.
    const xTo = gsap.quickTo(el, "x", {
      duration: 0.6,
      ease: "elastic.out(1, 0.4)", // Rebote sutil y elegante al detenerse
    });
    const yTo = gsap.quickTo(el, "y", {
      duration: 0.6,
      ease: "elastic.out(1, 0.4)",
    });

    // Animaciones independientes para el texto interior
    const textXTo = gsap.quickTo(textEl, "x", {
      duration: 0.6,
      ease: "elastic.out(1, 0.4)",
    });
    const textYTo = gsap.quickTo(textEl, "y", {
      duration: 0.6,
      ease: "elastic.out(1, 0.4)",
    });

    const handleMouseMove = (e: MouseEvent) => {
      // Obtenemos las dimensiones y posición del botón en la pantalla
      const { left, top, width, height } = el.getBoundingClientRect();

      // Calculamos la distancia del mouse al CENTRO del botón
      const relX = e.clientX - (left + width / 2);
      const relY = e.clientY - (top + height / 2);

      // Movemos el contenedor del botón hacia el mouse, escalado por la 'strength'
      xTo(relX * strength);
      yTo(relY * strength);

      // Movemos el texto en la misma dirección, pero solo al 45% de la distancia.
      // Este desfase crea una ilusión de profundidad (efecto parallax) muy sutil.
      textXTo(relX * strength * 0.45);
      textYTo(relY * strength * 0.45);
    };

    const handleMouseLeave = () => {
      // Al salir, devolvemos todo a su posición original (0, 0)
      // gsap.quickTo aplicará automáticamente la easing 'elastic.out' definida arriba
      xTo(0);
      yTo(0);
      textXTo(0);
      textYTo(0);
    };

    el.addEventListener("mousemove", handleMouseMove);
    el.addEventListener("mouseleave", handleMouseLeave);

    // Cleanup: eliminar listeners para evitar memory leaks
    return () => {
      el.removeEventListener("mousemove", handleMouseMove);
      el.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [strength]); // Se re-ejecuta solo si cambia la fuerza de atracción

  // Clases base compartidas para <a> y <button>
  // 'group' permite que los hijos reaccionen al hover del padre (group-hover)
  const sharedClasses = `group relative inline-flex items-center justify-center overflow-hidden rounded-full border border-espresso bg-espresso px-8 py-4 font-mono text-xs uppercase tracking-widest text-crema transition-colors duration-300 ${className}`;

  // Contenido interno del botón
  const content = (
    <>
      {/* 
        Capa de relleno líquido:
        - Está posicionada de forma absoluta cubriendo todo el botón.
        - Inicialmente está desplazada hacia abajo (`translate-y-full`), fuera de vista.
        - Al hacer hover en el padre (`group-hover`), se desliza hacia arriba (`translate-y-0`).
        - `ease-expo-out` (asumiendo que está definida en tailwind.config) da ese efecto de "llenado" rápido al inicio y frenado suave al final.
      */}
      <span
        aria-hidden="true"
        className="absolute inset-0 translate-y-full rounded-full bg-caramel transition-transform duration-500 ease-expo-out group-hover:translate-y-0"
      />

      {/* 
        El texto está en `relative z-10` para asegurarse de que quede POR ENCIMA 
        de la capa de relleno que sube. Usamos la ref para animarlo con GSAP.
      */}
      <span ref={textRef} className="relative z-10 inline-block">
        {children}
      </span>
    </>
  );

  // Patrón polimórfico: renderiza <a> si hay href, o <button> si hay onClick
  if (href) {
    return (
      <a
        // Type casting necesario porque buttonRef se declaró como HTMLElement genérico,
        // pero React requiere que el tipo del ref coincida con el elemento JSX real.
        ref={buttonRef as React.RefObject<HTMLAnchorElement>}
        href={href}
        className={sharedClasses}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      ref={buttonRef as React.RefObject<HTMLButtonElement>}
      type="button"
      onClick={onClick}
      className={sharedClasses}
    >
      {content}
    </button>
  );
}