"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

/**
 * Cursor personalizado contextual.
 * Usa `gsap.quickTo` para seguir el puntero a 60fps y delegación de eventos
 * sobre `[data-cursor]` para mostrar etiquetas contextuales al hacer hover.
 * Se desactiva automáticamente en dispositivos táctiles y prefers-reduced-motion.
 */
export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    if (prefersReducedMotion || isTouch) return;

    const el = cursorRef.current;
    if (!el) return;

    const xTo = gsap.quickTo(el, "x", { duration: 0.22, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.22, ease: "power3.out" });

    const handleMouseMove = (e: MouseEvent) => {
      setIsVisible(true);
      xTo(e.clientX);
      yTo(e.clientY);
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest("[data-cursor]");
      if (target) {
        setLabel(target.getAttribute("data-cursor"));
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest("[data-cursor]");
      if (target) {
        setLabel(null);
      }
    };

    const handleMouseLeaveWindow = () => setIsVisible(false);

    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseover", handleMouseOver);
    document.addEventListener("mouseout", handleMouseOut);
    document.addEventListener("mouseleave", handleMouseLeaveWindow);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("mouseout", handleMouseOut);
      document.removeEventListener("mouseleave", handleMouseLeaveWindow);
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`pointer-events-none fixed left-0 top-0 z-50 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[width,height,background-color,opacity] duration-300 ease-expo-out ${
        isVisible ? "opacity-100" : "opacity-0"
      } ${
        label
          ? "flex h-20 w-20 items-center justify-center bg-caramel text-crema shadow-lg"
          : "h-3.5 w-3.5 bg-espresso/80 mix-blend-difference"
      }`}
    >
      {label && (
        <span className="font-mono text-[10px] uppercase tracking-widest">
          {label}
        </span>
      )}
    </div>
  );
}
