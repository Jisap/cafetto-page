"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

interface MagneticButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  strength?: number;
}

/**
 * Botón magnético con relleno líquido al hacer hover.
 * Usa `gsap.quickTo` para interpolar x/y a 60fps sin crear nuevos tweens
 * en cada evento mousemove.
 */
export function MagneticButton({
  children,
  href,
  onClick,
  className = "",
  strength = 0.35,
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = buttonRef.current;
    const textEl = textRef.current;
    if (!el || !textEl) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    if (prefersReducedMotion || isTouch) return;

    const xTo = gsap.quickTo(el, "x", {
      duration: 0.6,
      ease: "elastic.out(1, 0.4)",
    });
    const yTo = gsap.quickTo(el, "y", {
      duration: 0.6,
      ease: "elastic.out(1, 0.4)",
    });
    const textXTo = gsap.quickTo(textEl, "x", {
      duration: 0.6,
      ease: "elastic.out(1, 0.4)",
    });
    const textYTo = gsap.quickTo(textEl, "y", {
      duration: 0.6,
      ease: "elastic.out(1, 0.4)",
    });

    const handleMouseMove = (e: MouseEvent) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      const relX = e.clientX - (left + width / 2);
      const relY = e.clientY - (top + height / 2);

      xTo(relX * strength);
      yTo(relY * strength);
      textXTo(relX * strength * 0.45);
      textYTo(relY * strength * 0.45);
    };

    const handleMouseLeave = () => {
      xTo(0);
      yTo(0);
      textXTo(0);
      textYTo(0);
    };

    el.addEventListener("mousemove", handleMouseMove);
    el.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      el.removeEventListener("mousemove", handleMouseMove);
      el.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [strength]);

  const sharedClasses = `group relative inline-flex items-center justify-center overflow-hidden rounded-full border border-espresso bg-espresso px-8 py-4 font-mono text-xs uppercase tracking-widest text-crema transition-colors duration-300 ${className}`;

  const content = (
    <>
      <span
        aria-hidden="true"
        className="absolute inset-0 translate-y-full rounded-full bg-caramel transition-transform duration-500 ease-expo-out group-hover:translate-y-0"
      />
      <span ref={textRef} className="relative z-10 inline-block">
        {children}
      </span>
    </>
  );

  if (href) {
    return (
      <a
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
