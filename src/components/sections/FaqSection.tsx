"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const FAQS = [
  {
    question: "¿Cada cuánto tostáis vuestros lotes?",
    answer:
      "Tostamos todos los martes y jueves en lotes pequeños de 12 kg. Así garantizamos que el café llegue en su ventana óptima de desgasificación y frescura.",
  },
  {
    question: "¿Qué diferencia hay entre proceso lavado, honey y natural?",
    answer:
      "El proceso define cómo se separa la semilla del fruto. El lavado da tazas más limpias y florales; el honey conserva parte del mucílago aportando dulzor; el natural seca la cereza entera al sol para lograr notas frutales intensas.",
  },
  {
    question: "¿Moléis el café en tienda según mi cafetera?",
    answer:
      "Sí. Aunque recomendamos moler justo antes de preparar, ajustamos la molienda al instante para Espresso, V60, AeroPress, Chemex, Prensa Francesa o Moka italiana.",
  },
  {
    question: "¿Tenéis opciones sin cafeína de especialidad?",
    answer:
      "Trabajamos un lote colombiano descafeinado mediante el método Sugarcane (acetato de etilo derivado de caña de azúcar), que mantiene el dulzor a panela y cacao sin químicos agresivos.",
  },
  {
    question: "¿Se puede reservar mesa o venir a catar?",
    answer:
      "La barra funciona por orden de llegada, pero los sábados a las 10:30 organizamos catas abiertas (cupping) de cuatro orígenes para grupos reducidos.",
  },
];

const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Acordeón de FAQs con animación fluida a `height: "auto"`.
 *
 * @description
 * En CSS puro no se puede transicionar de `height: 0` a `height: auto` sin
 * hacks de `max-height`. Motion mide automáticamente el alto real del DOM
 * y lo interpola en `opacity` y `height` sin saltos visuales.
 */
export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faqs"
      className="mx-auto max-w-5xl px-6 py-32 md:px-12"
    >
      <div className="mb-14">
        <span className="font-mono text-xs uppercase tracking-widest text-roast/60">
          05 / Preguntas frecuentes
        </span>
        <h2 className="mt-4 font-serif text-5xl italic leading-tight text-espresso md:text-6xl">
          Todo sobre nuestro grano
        </h2>
      </div>

      <div className="divide-y divide-espresso/15 border-y border-espresso/15">
        {FAQS.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <div key={faq.question} className="py-6">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex w-full items-center justify-between gap-6 text-left"
              >
                <span className="font-serif text-2xl italic text-espresso md:text-3xl">
                  {faq.question}
                </span>
                <motion.span
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: 0.25, ease: EASE_SMOOTH }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-espresso/20 font-mono text-lg text-espresso"
                >
                  +
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: EASE_SMOOTH }}
                    className="overflow-hidden"
                  >
                    <p className="pt-4 pr-12 text-base leading-relaxed text-roast/80">
                      {faq.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
