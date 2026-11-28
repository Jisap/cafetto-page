"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

/**
 * Componente Preloader editorial con contador progresivo (0% -> 100%) 
 * y efecto de cortina mediante `clip-path`.
 *
 * @description
 * Este componente maneja la pantalla de carga inicial con las siguientes 
 * características técnicas:
 * 1. **Rendimiento**: El contador anima un objeto JavaScript plano y muta 
 *    el DOM directamente vía `ref` en el `onUpdate` de GSAP. Esto evita 
 *    ~100 re-renders de React que ocurrirían si se usara `useState`.
 * 2. **Limpieza segura**: Usa `gsap.context()` para agrupar las animaciones 
 *    y revertirlas limpiamente en el cleanup, evitando fugas de memoria o 
 *    comportamientos erráticos en React Strict Mode.
 * 3. **Accesibilidad**: Respeta `prefers-reduced-motion`, saltando la animación 
 *    y mostrando el contenido inmediatamente si el usuario lo solicita.
 * 4. **SSR Safe**: Utiliza `useIsomorphicLayoutEffect` para evitar warnings 
 *    de hidratación en Next.js.
 */
export function Preloader() {
  // Estado para controlar cuándo la animación ha terminado y desmontar el preloader
  const [isDone, setIsDone] = useState(false);

  // Refs para seleccionar elementos del DOM sin depender de querySelector
  const containerRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    // 1. Accesibilidad: Verificar si el usuario prefiere movimiento reducido
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setIsDone(true); // Saltar animación y desmontar inmediatamente
      return;
    }

    // 2. GSAP Context: Agrupa todas las animaciones para una limpieza segura (Strict Mode)
    const ctx = gsap.context(() => {
      // Objeto plano para animar el valor numérico sin provocar re-renders de React
      const counter = { value: 0 };

      // Timeline principal que dispara el estado `isDone` al completarse
      const tl = gsap.timeline({
        onComplete: () => setIsDone(true),
      });

      // PASO 1: Entrada sutil de la marca (marca y subtítulo)
      tl.fromTo(
        brandRef.current,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }
      )
        // PASO 2: Contador 0 -> 100. 
        // Se superpone con la parte final de la entrada ("-=0.2") para fluidez.
        .to(
          counter,
          {
            value: 100,
            duration: 1.4,
            ease: "power2.inOut",
            onUpdate: () => {
              // Mutación directa del DOM: alto rendimiento, cero re-renders de React
              if (counterRef.current) {
                counterRef.current.textContent = `${Math.round(counter.value)}%`;
              }
            },
          },
          "-=0.2"
        )
        // PASO 3: Salida del texto de la marca hacia arriba
        .to(brandRef.current, {
          y: -20,
          opacity: 0,
          duration: 0.4,
          ease: "power2.in",
        })
        // PASO 4: Apertura de la cortina del contenedor principal.
        // inset(top right bottom left) -> 100% en bottom oculta todo hacia arriba.
        // Se superpone ligeramente con la salida del texto ("-=0.15").
        .to(
          containerRef.current,
          {
            clipPath: "inset(0% 0% 100% 0%)",
            duration: 0.9,
            ease: "power4.inOut",
          },
          "-=0.15"
        );
    }, containerRef); // El scope del contexto se limita al contenedor principal

    // Cleanup: Revierte todas las animaciones y estilos inyectados por GSAP
    return () => ctx.revert();
  }, []); // Array de dependencias vacío: solo se ejecuta una vez al montar

  // Si la animación terminó (o se saltó por accesibilidad), no renderizar nada
  if (isDone) return null;

  return (
    <div
      ref={containerRef}
      // Estado inicial del clip-path: visible al 100% (0% en todos los lados)
      style={{ clipPath: "inset(0% 0% 0% 0%)" }}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-espresso p-8 text-crema md:p-12"
      aria-hidden="true" // Oculto a lectores de pantalla ya que es solo decorativo/transicional
    >
      {/* Header del preloader */}
      <div className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-latte/70">
        <span>Cafetto Roastery</span>
        <span>Est. 2026</span>
      </div>

      {/* Centro: Marca principal (animada por GSAP) */}
      <div ref={brandRef} className="my-auto text-center opacity-0">
        <p className="font-serif text-5xl italic tracking-tight text-crema md:text-7xl">
          Cafetto
        </p>
        <p className="mt-2 font-mono text-xs uppercase tracking-[0.25em] text-caramel">
          Specialty Coffee Lab
        </p>
      </div>

      {/* Footer: Estado de carga y contador */}
      <div className="flex items-end justify-between">
        <span className="font-mono text-xs uppercase tracking-widest text-latte/60">
          Preparando extracción
        </span>
        {/* 
          NOTA: La clase `tabular-nums` es CRÍTICA aquí. 
          Fuerza a que todos los números tengan el mismo ancho, evitando que 
          el texto "tiemble" o se desplace horizontalmente mientras el contador cambia.
        */}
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