"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { TiltCard } from "@/components/animations/TiltCard";
import {
  SpringSelector,
  TAMANO_OPTIONS,
  TUESTE_OPTIONS,
} from "@/components/ui/SpringSelector";
import { useCart } from "@/lib/cart-context";
import { useToast } from "@/components/ui/ToastProvider";
import {
  MENU_CATEGORIES,
  MENU_ITEMS,
  type MenuCategory,
  type MenuItem,
} from "@/lib/menu-data";

/**
 * Sección Carta con tabs animados mediante `layoutId` de Framer Motion.
 *
 * @description
 * `layoutId="carta-active-tab"` le indica a Motion que el indicador visual
 * es el *mismo* elemento entre renders: al cambiar de pestaña, calcula la
 * diferencia de posición/tamaño (técnica FLIP) y la anima con física *spring*.
 */
export function CartaSection() {
  const [activeCategory, setActiveCategory] = useState<MenuCategory>("espresso");
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const { addItem } = useCart();
  const { notify } = useToast();

  useEffect(() => {
    if (!selectedItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedItem(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedItem]);

  const filteredItems = MENU_ITEMS.filter(
    (item) => item.category === activeCategory
  );

  return (
    <section
      id="carta"
      className="mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-6 py-32 md:px-12"
    >
      <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-caramel">
            04 / Carta
          </span>
          <h2 className="mt-4 font-serif text-5xl italic md:text-7xl">
            Nuestra selección de temporada
          </h2>
        </div>

        {/* Tabs con indicador compartido via layoutId.
            En móvil: grid 2 columnas para que quepan sin desbordarse.
            En desktop: fila única con rounded-full. */}
        <div
          role="tablist"
          aria-label="Categorías de la carta"
          className="grid w-full grid-cols-2 gap-1.5 rounded-2xl border border-crema/15 bg-crema/5 p-1.5 md:flex md:w-auto md:flex-nowrap md:rounded-full"
        >
          {MENU_CATEGORIES.map((category) => {
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(category.id)}
                className={`relative shrink-0 whitespace-nowrap rounded-full px-5 py-2 font-mono text-xs uppercase tracking-widest transition-colors ${isActive ? "text-espresso" : "text-crema/70 hover:text-crema"
                  }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="carta-active-tab"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-crema"
                  />
                )}
                <span className="relative z-10">{category.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid de productos con AnimatePresence */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeCategory}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {filteredItems.map((item) => (
            <TiltCard key={item.id}>
              <motion.article
                layoutId={`card-${item.id}`}
                onClick={() => setSelectedItem(item)}
                data-cursor="Ver"
                className="group flex h-full cursor-pointer flex-col justify-between rounded-2xl border border-crema/10 bg-crema/5 p-7 transition-colors hover:border-caramel/40 hover:bg-crema/10"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-caramel">
                      {item.origin}
                    </span>
                    <span className="font-mono text-sm tabular-nums text-crema">
                      {item.price.toFixed(2)} €
                    </span>
                  </div>
                  <h3 className="mt-3 font-serif text-3xl italic text-crema">
                    {item.name}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-crema/70">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                  {item.notes.map((note) => (
                    <span
                      key={note}
                      className="rounded-full border border-crema/15 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-latte"
                    >
                      {note}
                    </span>
                  ))}
                </div>
              </motion.article>
            </TiltCard>
          ))}
        </motion.div>
      </AnimatePresence>

      {/* Modal de detalle con Shared Element Transition */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedItem(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/80 p-6 backdrop-blur-sm"
          >
            <motion.div
              layoutId={`card-${selectedItem.id}`}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-crema/15 bg-roast p-8 text-crema shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-mono text-xs uppercase tracking-widest text-caramel">
                  {selectedItem.origin}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="rounded-full border border-crema/20 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-crema/70 transition-colors hover:border-crema hover:text-crema"
                >
                  Cerrar · Esc
                </button>
              </div>

              <h3 className="mt-4 font-serif text-4xl italic md:text-5xl">
                {selectedItem.name}
              </h3>
              <p className="mt-4 text-base leading-relaxed text-crema/80">
                {selectedItem.description}
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {selectedItem.notes.map((note) => (
                  <span
                    key={note}
                    className="rounded-full border border-crema/20 px-3 py-1 font-mono text-xs uppercase tracking-wider text-latte"
                  >
                    {note}
                  </span>
                ))}
              </div>

              {selectedItem.category !== "pasteleria" && (
                <div className="mt-6 space-y-4">
                  <SpringSelector
                    label="Tamaño"
                    layoutId="modal-tamano-pill"
                    options={TAMANO_OPTIONS}
                    defaultValue="doppio"
                  />
                  <SpringSelector
                    label="Tueste"
                    layoutId="modal-tueste-pill"
                    options={TUESTE_OPTIONS}
                    defaultValue="medium"
                  />
                </div>
              )}

              <div className="mt-8 flex items-center justify-between border-t border-crema/10 pt-6">
                <span className="font-serif text-3xl tabular-nums">
                  {selectedItem.price.toFixed(2)} €
                </span>
                <button
                  type="button"
                  onClick={() => {
                    addItem(selectedItem);
                    notify(`${selectedItem.name} añadido`, selectedItem.origin);
                    setSelectedItem(null);
                  }}
                  className="rounded-full bg-crema px-6 py-3 font-mono text-xs uppercase tracking-widest text-espresso transition-colors hover:bg-latte"
                >
                  Añadir al pedido
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Imagen editorial con ImageReveal */}
      <ImageReveal className="mt-16 aspect-[21/9] w-full rounded-2xl">
        <img
          src="/56c75670-5516-48e6-bd45-afb174683adb.png"
          alt="Extracción de café de especialidad en Cafetto"
          className="h-full w-full object-cover"
        />
      </ImageReveal>
    </section>
  );
}
