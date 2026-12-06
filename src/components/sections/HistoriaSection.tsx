"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

gsap.registerPlugin(ScrollTrigger);

const HISTORIA_TEXT =
  "Cafetto nació de una obsesión simple: entender por qué una misma semilla sabe diferente según cómo y dónde crece, cómo se recoge y cómo se tuesta. Visitamos fincas en Etiopía, Colombia y Guatemala. Hablamos con los productores. Aprendimos que el café no se hace en la cafetería, se hace en la tierra. Hoy tostamos en pequeños lotes para preservar cada matiz que el productor cultivó durante meses.";

/**
 * Sección Historia: texto largo que se "ilumina" palabra por palabra al scrollear.
 *
 * @description
 * Cada palabra del párrafo comienza en `opacity: 0.15` y llega a `opacity: 1`
 * conforme el usuario avanza por la sección. El efecto se logra con un
 * ScrollTrigger individual por palabra, todos dentro de un `gsap.context()`
 * para limpieza segura.
 *
 * Conceptos clave:
 * 1. **staggered ScrollTriggers**: En lugar de un solo tween con `stagger`,
 *    creamos un ScrollTrigger por palabra para que cada una tenga su propio
 *    punto de entrada en el scroll, ligado a su posición real en el DOM.
 * 2. **start/end relativos al trigger**: Usamos `"top 85%"` y `"top 55%"` como
 *    referencia de la propia palabra (el trigger ES la palabra), no la sección.
 *    Así el efecto "sigue" al scroll de forma natural aunque el texto sea largo.
 * 3. **scrub: 0.5**: Vincula el fade al scroll con 0.5s de suavizado.
 *    Valores bajos responden rápido; valores altos dan más inercia visual.
 * 4. **markers: false**: Desactivados en producción. Cambiar a `true` para depurar.
 */
export function HistoriaSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);

  useIsomorphicLayoutEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = gsap.context(() => {
      const words = textRef.current?.querySelectorAll("[data-word]"); //words son cada una de las palabras, se les asigna data-word para poder identificarlas y aplicarles el efecto
      if (!words?.length) return;

      if (prefersReducedMotion) {
        gsap.set(words, { opacity: 1, color: "var(--color-espresso)" });
        return;
      }

      words.forEach((word) => {
        gsap.fromTo(
          word,
          { opacity: 0.12, color: "var(--color-roast)" },
          {
            opacity: 1,
            color: "var(--color-espresso)",
            ease: "none",
            scrollTrigger: {
              trigger: word,       // Cada palabra es su propio trigger
              start: "top 88%",    // Empieza a iluminarse cuando entra en el 88% del viewport
              end: "top 50%",      // Llega a opacity-100 cuando alcanza el 50% del viewport
              scrub: 0.5,          // Ligado al scroll con 0.5s de suavizado
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Dividimos el texto en palabras en el servidor (sin JS del cliente) para que
  // el marcado HTML sea correcto desde el primer render y no haya layout shift.
  const words = HISTORIA_TEXT.split(" ");

  return (
    <section
      id="historia"
      ref={sectionRef}
      className="mx-auto max-w-7xl px-6 py-32 md:px-12 md:py-48"
    >
      {/* Cabecera de sección */}
      <div className="mb-16 flex items-center gap-6">
        <span className="font-mono text-xs uppercase tracking-widest text-roast/60">
          02 / Historia
        </span>
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-espresso/10"
        />
      </div>

      {/* Título fijo de la sección */}
      <h2 className="mb-16 max-w-sm font-serif text-4xl italic leading-tight text-espresso md:text-5xl">
        De la semilla<br />a tu taza
      </h2>

      {/* Párrafo iluminado por scroll */}
      <p
        ref={textRef}
        className="max-w-3xl text-2xl font-light leading-relaxed text-roast/20 md:text-3xl md:leading-relaxed"
        aria-label={HISTORIA_TEXT}
      >
        {words.map((word, i) => (
          <span
            key={`historia-word-${i}`}
            // `inline-block` necesario: `opacity` no funciona bien en `inline` en algunos navegadores
            className="inline-block"
          >
            <span data-word className="inline-block will-change-[opacity,color]">
              {word}
            </span>
            {i < words.length - 1 ? "\u00A0" : ""}
          </span>
        ))}
      </p>

      {/* Dato editorial lateral + fotografía */}
      <div className="mt-20 grid items-center gap-10 border-t border-espresso/10 pt-10 md:grid-cols-2">
        <ImageReveal className="aspect-[16/10] w-full rounded-2xl">
          <img
            src={encodeURI("/café artesanal-05.png")}
            alt="Selección y tueste artesanal en Cafetto"
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </ImageReveal>

        <div className="flex items-start gap-8 md:ml-auto md:max-w-sm">
          <span className="font-serif text-6xl italic text-caramel">4</span>
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-roast/60">
              Orígenes activos
            </p>
            <p className="mt-1 text-sm text-roast/80">
              Etiopía, Colombia, Guatemala y Kenia — cosecha 2025/26
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
