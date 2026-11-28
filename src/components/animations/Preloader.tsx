"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

/**
 * Preloader editorial con contador 0 -> 100 y cortina clip-path.
 * Anima el contador mutando el DOM directamente vía ref para evitar re-renders
 * y usa gsap.context() para una limpieza segura en React StrictMode.
 */
export function Preloader() {
  const [isDone, setIsDone] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setIsDone(true);
      return;
    }

    const ctx = gsap.context(() => {
      const counter = { value: 0 };
      const tl = gsap.timeline({
        onComplete: () => setIsDone(true),
      });

      // 1. Entrada sutil de la marca
      tl.fromTo(
        brandRef.current,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }
      )
        // 2. Contador 0 -> 100 en paralelo con la parte final de la entrada
        .to(
          counter,
          {
            value: 100,
            duration: 1.4,
            ease: "power2.inOut",
            onUpdate: () => {
              if (counterRef.current) {
                counterRef.current.textContent = `${Math.round(counter.value)}%`;
              }
            },
          },
          "-=0.2"
        )
        // 3. Salida del texto y apertura de cortina con clip-path
        .to(brandRef.current, {
          y: -20,
          opacity: 0,
          duration: 0.4,
          ease: "power2.in",
        })
        .to(
          containerRef.current,
          {
            clipPath: "inset(0% 0% 100% 0%)",
            duration: 0.9,
            ease: "power4.inOut",
          },
          "-=0.15"
        );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  if (isDone) return null;

  return (
    <div
      ref={containerRef}
      style={{ clipPath: "inset(0% 0% 0% 0%)" }}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-espresso p-8 text-crema md:p-12"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-latte/70">
        <span>Cafetto Roastery</span>
        <span>Est. 2026</span>
      </div>

      <div ref={brandRef} className="my-auto text-center opacity-0">
        <p className="font-serif text-5xl italic tracking-tight text-crema md:text-7xl">
          Cafetto
        </p>
        <p className="mt-2 font-mono text-xs uppercase tracking-[0.25em] text-caramel">
          Specialty Coffee Lab
        </p>
      </div>

      <div className="flex items-end justify-between">
        <span className="font-mono text-xs uppercase tracking-widest text-latte/60">
          Preparando extracción
        </span>
        <span
          ref={counterRef}
          className="font-serif text-5xl tabular-nums text-crema md:text-7xl"
        >
          0%
        </span>
      </div>
    </div>
  );
}
