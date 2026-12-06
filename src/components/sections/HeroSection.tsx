"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TextReveal } from "@/components/animations/TextReveal";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

const HeroCanvas = dynamic(
  () => import("@/components/three/HeroCanvas").then((m) => m.HeroCanvas),
  { ssr: false }
);

gsap.registerPlugin(ScrollTrigger);

/**
 * Hero section con parallax multicapa usando GSAP ScrollTrigger + scrub.
 *
 * @description
 * El parallax se consigue asignando velocidades de desplazamiento distintas
 * a cada capa del Hero conforme el usuario hace scroll.
 *
 * Capas y sus velocidades (a mayor `yPercent` negativo, más rápido sube):
 * - Fondo decorativo de puntos/grano  → speed factor 0.5 (más lento que el scroll)
 * - Número editorial grande           → speed factor 0.35
 * - Texto principal (h1 + párrafo)    → fijo con ligero fade-out de opacidad
 *
 * Conceptos clave:
 * 1. **scrub: true** (o un número como `scrub: 1.5`): Vincula la animación al
 *    progreso del scroll en lugar de dispararla una sola vez. Con `scrub: 1.5`
 *    la animación sigue al scroll con 1.5s de suavizado extra.
 * 2. **pin**: Fija el elemento en pantalla mientras el ScrollTrigger está activo.
 * 3. **gsap.context()**: Agrupa todos los ScrollTriggers para limpiarlos en bloque
 *    al desmontar el componente (patrón correcto en React).
 */
export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const grainRef = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // --- Capa 1: fondo de grano decorativo (parallax lento) ---
      // yPercent negativo → se mueve hacia arriba más lento que el scroll,
      // creando sensación de profundidad (capa más "lejana").
      gsap.to(grainRef.current, {
        yPercent: -20,
        ease: "none", // ease: "none" es obligatorio con scrub para movimiento lineal
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 1.5, // 1.5s de suavizado extra sobre el scroll real
        },
      });

      // --- Capa 2: número editorial grande (parallax medio) ---
      gsap.to(numberRef.current, {
        yPercent: -40,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "60% top",
          scrub: 1,
        },
      });

      // --- Capa 3: contenido textual (fade-out al salir de pantalla) ---
      gsap.to(contentRef.current, {
        opacity: 0,
        yPercent: -15,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "40% top",
          end: "80% top",
          scrub: 0.8,
        },
      });
    }, sectionRef); // scope del contexto = sectionRef (todos los triggers son relativos a él)

    return () => ctx.revert(); // limpia todos los ScrollTriggers del contexto al desmontar
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden px-6 py-16 md:px-12 md:py-24"
    >
      {/* Capa 1: grano/textura decorativa de fondo (parallax lento) */}
      <div
        ref={grainRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.04]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundSize: "200px 200px",
        }}
      />

      {/* Escena 3D de fondo con React Three Fiber */}
      <HeroCanvas />

      {/* Capa 2: número editorial grande (parallax medio, desaparece al scrollear) */}
      <div
        ref={numberRef}
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 bottom-24 select-none font-serif text-[22vw] leading-none text-espresso/[0.04] md:-right-4"
      >
        01
      </div>

      {/* Barra superior de metadatos */}
      <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.2em] text-roast/70">
        <span>Tostadero de Especialidad</span>
        <span>Madrid · Est. 2026</span>
      </div>

      {/* Capa 3: contenido principal */}
      <div ref={contentRef} className="my-auto max-w-5xl py-12">
        <TextReveal
          as="h1"
          text="El arte lento de la extracción perfecta."
          delay={2.1}
          className="font-serif text-5xl leading-[0.95] tracking-tight text-espresso sm:text-6xl md:text-8xl lg:text-9xl"
        />

        <TextReveal
          as="p"
          text="Granos de origen único tostados en pequeños lotes cada semana para despertar cada matiz en tu taza."
          delay={2.45}
          stagger={0.025}
          className="mt-8 max-w-xl text-lg leading-relaxed text-roast/80 md:text-xl"
        />

        <div className="mt-10">
          <MagneticButton href="#carta">Explorar la carta</MagneticButton>
        </div>
      </div>

      {/* Barra inferior de navegación */}
      <div className="flex items-center justify-between border-t border-espresso/10 pt-6 font-mono text-xs uppercase tracking-widest text-espresso/60">
        <span>Scroll para explorar</span>
        <span>01 / Intro</span>
      </div>
    </section>
  );
}
