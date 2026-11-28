"use client";

import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useEffect } from "react";
import { useSmoothScrollTo } from "@/hooks/useSmoothScrollTo";

const NAV_LINKS = [
  { label: "Historia", href: "#historia" },
  { label: "Orígenes", href: "#origenes" },
  { label: "Carta", href: "#carta" },
];

/**
 * Navbar editorial con hide/show al hacer scroll.
 * Los enlaces ancla usan `useSmoothScrollTo` para delegar el scroll a Lenis
 * en lugar de provocar el salto brusco del navegador nativo.
 */
export function Navbar() {
  const navRef = useRef<HTMLElement>(null);
  const scrollTo = useSmoothScrollTo();

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let isHidden = false;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const shouldHide = currentScrollY > 80 && currentScrollY > lastScrollY;

      if (shouldHide !== isHidden) {
        isHidden = shouldHide;
        gsap.to(navRef.current, {
          yPercent: shouldHide ? -100 : 0,
          duration: 0.45,
          ease: "power3.out",
          overwrite: "auto",
        });
      }

      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    e.preventDefault();
    scrollTo(href, -80); // -80px para compensar la altura de la propia navbar
  };

  return (
    <header
      ref={navRef}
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
        </nav>

        <a
          href="#carta"
          onClick={(e) => handleAnchorClick(e, "#carta")}
          className="rounded-full bg-espresso px-5 py-2 font-mono text-xs uppercase tracking-widest text-crema transition-colors hover:bg-roast"
        >
          Pedir café
        </a>
      </div>
    </header>
  );
}
