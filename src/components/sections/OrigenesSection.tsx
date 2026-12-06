"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";

gsap.registerPlugin(ScrollTrigger);

const ORIGENES = [
  {
    id: "etiopia",
    numero: "01",
    pais: "Etiopía",
    region: "Yirgacheffe",
    altitud: "1.800 – 2.200 m",
    proceso: "Lavado",
    notas: ["Jazmín", "Durazno", "Té negro"],
    descripcion:
      "La cuna del café. Los granos de Yirgacheffe crecen entre plantas de enset y plataneros bajo sombra densa. Su perfil floral es único en el mundo.",
    color: "bg-roast",
    textColor: "text-crema",
    accentColor: "text-caramel",
    image: "/café artesanal-01.png",
  },
  {
    id: "colombia",
    numero: "02",
    pais: "Colombia",
    region: "Huila",
    altitud: "1.600 – 1.900 m",
    proceso: "Honey",
    notas: ["Panela", "Ciruela", "Chocolate"],
    descripcion:
      "La finca La Palma en Huila trabaja con proceso honey: el grano se seca con parte del mucílago intacto, aportando dulzor y cuerpo excepcionales.",
    color: "bg-sage",
    textColor: "text-crema",
    accentColor: "text-latte",
    image: "/café artesanal-02.png",
  },
  {
    id: "guatemala",
    numero: "03",
    pais: "Guatemala",
    region: "Antigua",
    altitud: "1.500 – 1.700 m",
    proceso: "Natural",
    notas: ["Fresa", "Vainilla", "Almendra"],
    descripcion:
      "El suelo volcánico de Antigua aporta una acidez brillante y un cuerpo cremoso. El proceso natural intensifica las notas frutales fermentadas.",
    color: "bg-caramel",
    textColor: "text-espresso",
    accentColor: "text-roast",
    image: "/café artesanal-03.png",
  },
  {
    id: "kenia",
    numero: "04",
    pais: "Kenia",
    region: "Kirinyaga",
    altitud: "1.700 – 2.100 m",
    proceso: "Doble lavado",
    notas: ["Grosella negra", "Tomate", "Cítrico"],
    descripcion:
      "El doble lavado keniano (método washed two-stage) extrae un perfil de alta acidez con un finish largo y complejo. Uno de los cafés más buscados del mundo.",
    color: "bg-espresso",
    textColor: "text-crema",
    accentColor: "text-caramel",
    image: "/café artesanal-04.png",
  },
];

/**
 * Sección Orígenes: galería horizontal con scroll vertical (pinning).
 *
 * @description
 * El patrón "scroll horizontal dentro de scroll vertical" es uno de los efectos
 * más reconocibles de las webs de agencia premium. Se construye en 3 pasos:
 *
 * 1. **pin**: El contenedor exterior queda fijo en pantalla (`pin: true`) mientras
 *    el ScrollTrigger está activo. El usuario sigue scrolleando verticalmente pero
 *    visualmente la sección no se mueve.
 *
 * 2. **Traducción horizontal**: Mientras la sección está pinada, animamos el
 *    carril interior con `x` hacia la izquierda, creando la ilusión de scroll
 *    horizontal. El valor es negativo para desplazar de derecha a izquierda.
 *
 * 3. **Cálculo del recorrido**: El valor de `x` que necesitamos es exactamente
 *    la diferencia entre el ancho del carril y el ancho del viewport.
 *    Usamos una función lambda `() => -(track.scrollWidth - window.innerWidth)`
 *    para que se recalcule en cada resize con `invalidateOnRefresh: true`.
 *
 * 4. **end dinámico**: `end` también es una función para recalcularse en resize.
 *    Sin esto, el pin terminaría antes o después de lo necesario.
 *
 * IMPORTANTE — Dos errores comunes:
 * - `ScrollTrigger.matchMedia` está deprecado desde GSAP 3.11. Usar `gsap.matchMedia()`.
 * - `overflow-hidden` en el elemento pinado (o sus padres) rompe el pin porque
 *   GSAP necesita poder mover el elemento fuera de sus límites originales.
 *   Nunca pongas overflow-hidden en la sección que se va a pinar.
 */
export function OrigenesSection() {
  const sectionRef = useRef<HTMLElement>(null);  // Representa la sección completa
  const trackRef = useRef<HTMLDivElement>(null); // Representa el carril horizontal

  useIsomorphicLayoutEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const ctx = gsap.context(() => {
      // gsap.matchMedia() es la API moderna (GSAP 3.11+).
      // ScrollTrigger.matchMedia() está deprecado y eliminado en versiones recientes.
      const mm = gsap.matchMedia();

      // Define un breakpoint para pantallas de 768px o más
      mm.add("(min-width: 768px)", () => {
        // Función que calcula el desplazamiento real en el momento de ejecutarse
        // y cada vez que el viewport cambia de tamaño (invalidateOnRefresh).
        const getX = () => -(track.scrollWidth - window.innerWidth);

        // Skew dinámico ligado a la velocidad del scroll:
        // quickTo permite actualizar skewX a 60fps sin crear tweens nuevos.
        const cards = track.querySelectorAll("[data-origin-card]");
        const skewTo = gsap.quickTo(cards, "skewX", {
          duration: 0.4,
          ease: "power3.out",
        });
        const clampSkew = gsap.utils.clamp(-8, 8);

        gsap.to(track, {
          x: getX,      // valor calculado dinámicamente en cada refresh
          ease: "none", // ease: "none" obligatorio con scrub para 1:1 con scroll
          scrollTrigger: {
            trigger: section,
            start: "top top",
            // Multiplicamos por 1.5 para que el recorrido se sienta pausado y editorial,
            // en lugar de terminar en un par de golpes de rueda.
            end: () => `+=${(track.scrollWidth - window.innerWidth) * 1.5}`,
            pin: true, // fijar la sección durante el scroll horizontal
            scrub: 1, // 1s de suavizado
            anticipatePin: 1, // evita el salto visual al activar el pin
            invalidateOnRefresh: true, // recalcular x y end si la ventana cambia de tamaño
            onUpdate: (self) => {
              // Convertimos la velocidad (px/s) en un ángulo suave limitado a [-8deg, 8deg]
              const skew = clampSkew(self.getVelocity() / -300);
              skewTo(skew);
            },
          },
        });

        // Función de cleanup que matchMedia llama al salir del breakpoint
        return () => {
          gsap.set(track, { x: 0 }); // resetear posición si se reduce la ventana
          gsap.set(cards, { skewX: 0 });
        };
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="origenes"
      ref={sectionRef}
      className="bg-crema"
    >
      {/* Cabecera de sección (dentro del pin, siempre visible) */}
      <div className="mx-auto max-w-7xl px-6 pb-8 pt-24 md:px-12">
        <div className="mb-8 flex items-center gap-6">
          <span className="font-mono text-xs uppercase tracking-widest text-roast/60">
            03 / Orígenes
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-espresso/10" />
        </div>

        <h2 className="font-serif text-4xl italic leading-tight text-espresso md:text-5xl">
          Cuatro países,<br />un mismo rigor
        </h2>

        <p className="mt-3 font-mono text-xs uppercase tracking-widest text-roast/50 md:hidden">
          ← Desliza para explorar
        </p>

        <p className="mt-3 hidden font-mono text-xs uppercase tracking-widest text-roast/50 md:block">
          Scroll para explorar →
        </p>
      </div>

      {/* Carril horizontal de tarjetas (en móvil: swipe nativo con snap; en desktop: pin GSAP) */}
      <div className="overflow-x-auto snap-x snap-mandatory md:overflow-visible">
        <div
          ref={trackRef}
          className="flex gap-4 px-6 pb-16 md:gap-6 md:px-12"
          style={{ width: "max-content" }} // necesario para que scrollWidth > clientWidth
        >
          {ORIGENES.map((origen) => (
            <article
              key={origen.id}
              data-origin-card
              data-cursor="Explorar"
              className={`flex w-[80vw] flex-shrink-0 snap-center flex-col justify-between rounded-2xl p-8 will-change-transform md:w-[48vw] lg:w-[42vw] ${origen.color} ${origen.textColor}`}
              style={{ minHeight: "65vh" }}
            >
            {/* Cabecera de la tarjeta */}
            <div className="flex items-start justify-between">
              <span
                className={`font-mono text-xs uppercase tracking-widest opacity-60`}
              >
                {origen.numero}
              </span>
              <span
                className={`font-mono text-xs uppercase tracking-widest opacity-60`}
              >
                {origen.proceso}
              </span>
            </div>

            {/* País y región */}
            <div>
              <p className={`font-mono text-xs uppercase tracking-widest opacity-60`}>
                {origen.region} · {origen.altitud}
              </p>
              <h3 className="mt-2 font-serif text-5xl italic leading-none">
                {origen.pais}
              </h3>
            </div>

            {/* Fotografía editorial del origen */}
            <div className="my-4 aspect-[16/9] w-full overflow-hidden rounded-xl">
              <img
                src={encodeURI(origen.image)}
                alt={`${origen.pais} — ${origen.region}`}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>

            {/* Notas de cata */}
            <div>
              <p className={`mb-3 font-mono text-[10px] uppercase tracking-widest opacity-50`}>
                Notas de cata
              </p>
              <div className="flex flex-wrap gap-2">
                {origen.notas.map((nota) => (
                  <span
                    key={nota}
                    className={`rounded-full border border-current px-3 py-1 font-mono text-xs opacity-80`}
                  >
                    {nota}
                  </span>
                ))}
              </div>
            </div>

            {/* Descripción */}
            <p className="text-sm leading-relaxed opacity-80">
              {origen.descripcion}
            </p>
          </article>
        ))}
        </div>
      </div>
    </section>
  );
}
