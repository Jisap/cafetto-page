"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

gsap.registerPlugin(ScrollTrigger);

interface InfiniteMarqueeProps {
  items?: string[];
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
 * Marquee infinito que invierte su dirección y acelera según el scroll.
 *
 * @description
 * Duplica el carril al 200% y anima `xPercent: -50` en bucle (`repeat: -1`).
 * Un `ScrollTrigger` global escucha `onUpdate` para modular `timeScale`:
 * - Dirección hacia abajo (`1`) o hacia arriba (`-1`).
 * - Boost proporcional a `self.getVelocity()`, que vuelve suavemente a `±1`.
 */
export function InfiniteMarquee({
  items = DEFAULT_ITEMS,
  className = "",
}: InfiniteMarqueeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const track = trackRef.current;
      if (!track) return;

      const tween = gsap.to(track, {
        xPercent: -50,
        repeat: -1,
        duration: 24,
        ease: "none",
      });

      const clampBoost = gsap.utils.clamp(1, 4);

      ScrollTrigger.create({
        onUpdate: (self) => {
          const direction = self.direction === -1 ? -1 : 1;
          const boost = clampBoost(1 + Math.abs(self.getVelocity()) / 800);

          gsap.to(tween, {
            timeScale: direction * boost,
            duration: 0.3,
            ease: "power2.out",
            overwrite: "auto",
            onComplete: () => {
              gsap.to(tween, {
                timeScale: direction,
                duration: 0.6,
                ease: "power2.out",
              });
            },
          });
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const renderTrack = (prefix: string) =>
    items.map((item, i) => (
      <span key={`${prefix}-${i}`} className="flex items-center gap-8">
        <span className="font-serif text-4xl italic tracking-tight md:text-6xl">
          {item}
        </span>
        <span className="h-2 w-2 rounded-full bg-caramel" aria-hidden="true" />
      </span>
    ));

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden border-y border-espresso/10 py-8 select-none ${className}`}
    >
      <div
        ref={trackRef}
        className="flex w-max items-center gap-8 will-change-transform"
      >
        {renderTrack("a")}
        {renderTrack("b")}
      </div>
    </div>
  );
}
