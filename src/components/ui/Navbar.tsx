"use client";

import { useRef, useEffect } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useSmoothScrollTo } from "@/hooks/useSmoothScrollTo";

const NAV_LINKS = [
  { label: "Historia", href: "#historia" },
  { label: "Orígenes", href: "#origenes" },
  { label: "Carta", href: "#carta" },
];

/**
 * Navbar editorial con comportamiento hide/show inteligente al hacer scroll.
 *
 * @description
 * Detecta la dirección del scroll y anima la propiedad `yPercent` del navbar
 * usando GSAP. Está diseñado para máximo rendimiento:
 * 1. **Cero re-renders**: No usa `useState` para la visibilidad. La lógica de
 *    scroll y la mutación del DOM viven aisladas en el `useEffect`.
 * 2. **Listener pasivo**: `{ passive: true }` le indica al navegador que este
 *    evento no llamará a `preventDefault()`, permitiendo que el hilo principal
 *    no se bloquee y el scroll nativo sea más fluido.
 * 3. **Overwrite inteligente**: `overwrite: "auto"` en GSAP asegura que si el
 *    usuario cambia la dirección del scroll bruscamente, la animación anterior
 *    se cancela inmediatamente, evitando conflictos visuales o "glitches".
 * 4. **Umbral de activación**: Solo se oculta después de 80px de scroll hacia
 *    abajo, evitando que desaparezca por micro-movimientos accidentales en la parte superior.
 * 5. **Scroll suave en anchors**: Los enlaces internos (#historia, #carta, etc.)
 *    delegan el scroll a Lenis vía `useSmoothScrollTo`, evitando el salto brusco
 *    del navegador que rompería la ilusión del smooth scroll.
 */
export function Navbar() {
  const navRef = useRef<HTMLElement>(null);
  // Hook que devuelve un `scrollTo` suave delegado a Lenis (con fallback nativo).
  const scrollTo = useSmoothScrollTo();

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let isHidden = false;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Lógica: Ocultar si hemos bajado más de 80px Y la dirección es hacia abajo
      const shouldHide = currentScrollY > 80 && currentScrollY > lastScrollY;

      // Solo animamos si el estado de visibilidad ha cambiado realmente
      if (shouldHide !== isHidden) {
        isHidden = shouldHide;

        gsap.to(navRef.current, {
          yPercent: shouldHide ? -100 : 0, // -100% lo saca completamente hacia arriba
          duration: 0.45,
          ease: "power3.out",
          overwrite: "auto", // CRÍTICO: cancela animaciones en curso para respuestas inmediatas
        });
      }

      lastScrollY = currentScrollY;
    };

    // { passive: true } mejora el rendimiento del scroll en móviles y desktop
    window.addEventListener("scroll", handleScroll, { passive: true });

    // Cleanup: eliminar el listener al desmontar el componente
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /**
   * Intercepta el clic en un anchor para usar `lenis.scrollTo` en lugar del
   * comportamiento nativo del navegador. El offset de -80px compensa la altura
   * de la propia navbar fija para que la sección no quede oculta detrás de ella.
   */
  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    e.preventDefault();
    scrollTo(href, -80);
  };

  return (
    <header
      ref={navRef}
      // El navbar está fijo en la parte superior con backdrop-blur para un efecto "vidrio"
      className="fixed inset-x-0 top-0 z-40 border-b border-espresso/10 bg-crema/80 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 md:px-12">
        <Link
          href="/"
          className="font-serif text-2xl italic tracking-tight text-espresso transition-opacity hover:opacity-75"
        >
          Cafetto
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleAnchorClick(e, item.href)}
              className="font-mono text-xs uppercase tracking-widest text-espresso/70 transition-colors hover:text-espresso"
            >
              {item.label}
            </a>
          ))}
          <Link
            href="/tostadero"
            className="font-mono text-xs uppercase tracking-widest text-espresso/70 transition-colors hover:text-espresso"
          >
            Tostadero
          </Link>
        </nav>

        <div className="flex items-center gap-3 md:gap-4">
          <Link
            href="/tostadero"
            className="font-mono text-xs uppercase tracking-widest text-espresso/70 transition-colors hover:text-espresso md:hidden"
          >
            Tostadero
          </Link>
          <a
            href="#carta"
            onClick={(e) => handleAnchorClick(e, "#carta")}
            className="rounded-full bg-espresso px-3.5 py-2 font-mono text-xs uppercase tracking-widest text-crema transition-colors hover:bg-roast md:px-5"
          >
            Pedir café
          </a>
        </div>
      </div>
    </header>
  );
}
