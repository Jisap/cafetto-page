"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

gsap.registerPlugin(ScrollTrigger);

interface SectionThemeTriggerProps {
  children: ReactNode;
  /** Color de fondo destino (actualiza `--background` en `:root`) */
  bg: string;
  /** Color de texto destino (actualiza `--foreground` en `:root`) */
  fg: string;
  className?: string;
}

/**
 * Cambia suavemente las variables CSS globales (`--background` y `--foreground`)
 * cuando la sección entra en el viewport, tanto al bajar (`onEnter`) como al
 * subir (`onEnterBack`).
 */
export function SectionThemeTrigger({
  children,
  bg,
  fg,
  className = "",
}: SectionThemeTriggerProps) {
  const triggerRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const el = triggerRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const applyTheme = () => {
      if (prefersReducedMotion) {
        document.documentElement.style.setProperty("--background", bg);
        document.documentElement.style.setProperty("--foreground", fg);
        return;
      }

      gsap.to(document.documentElement, {
        "--background": bg,
        "--foreground": fg,
        duration: 0.75,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: "top 55%",
        end: "bottom 45%",
        onEnter: applyTheme,
        onEnterBack: applyTheme,
      });
    }, triggerRef);

    return () => ctx.revert();
  }, [bg, fg]);

  return (
    <div ref={triggerRef} className={className}>
      {children}
    </div>
  );
}
