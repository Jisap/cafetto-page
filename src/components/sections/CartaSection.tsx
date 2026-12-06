"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { TiltCard } from "@/components/animations/TiltCard";
import {
  SpringSelector,
  TAMANO_OPTIONS,
  TUESTE_OPTIONS,
} from "@/components/ui/SpringSelector";

const LiquidImage = dynamic(
  () => import("@/components/three/LiquidImage").then((m) => m.LiquidImage),
  {
    ssr: false,
    loading: () => (
      <img
        src={encodeURI("/café artesanal-06.png")}
        alt="Extracción de café de especialidad en Cafetto"
        className="h-full w-full object-cover"
      />
    ),
  }
);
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
 * Este componente gestiona una sección completa de menú/carta con tres capas visuales:
 * 1. Tabs con indicador compartido (FLIP animation)
 * 2. Grid de productos con transición entre categorías
 * 3. Modal de detalle con shared element transition desde la tarjeta
 *
 * @requires CartProvider - Debe estar envuelto en el contexto del carrito
 * @requires ToastProvider - Debe estar envuelto en el contexto de notificaciones
 */
export function CartaSection() {
  // Estado local: categoría activa en los tabs
  const [activeCategory, setActiveCategory] = useState<MenuCategory>("espresso");

  // Estado local: item seleccionado para mostrar en modal (null = modal cerrado)
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  // Hooks de contexto para carrito y notificaciones
  const { addItem } = useCart();
  const { notify } = useToast();

  // Efecto para cerrar el modal con la tecla Escape
  // Se registra un listener global que se limpia al desmontar o cambiar selectedItem
  useEffect(() => {
    if (!selectedItem) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedItem(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedItem]);

  // Filtrar items según la categoría activa
  const filteredItems = MENU_ITEMS.filter(
    (item) => item.category === activeCategory
  );

  return (
    <section
      id="carta"
      className="mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-6 py-32 md:px-12"
    >
      {/* Header de la sección con título y tabs */}
      <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-caramel">
            04 / Carta
          </span>
          <h2 className="mt-4 font-serif text-5xl italic md:text-7xl">
            Nuestra selección de temporada
          </h2>
        </div>

        {/* Tabs de categorías con indicador animado compartido
            - Móvil: grid 2 columnas para evitar desbordamiento
            - Desktop: fila única con rounded-full
            - El indicador pill usa layoutId para animar su movimiento entre tabs */}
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
                {/* Indicador visual del tab activo
                    layoutId="carta-active-tab" le dice a Motion que este es el MISMO elemento
                    entre renders. Al cambiar de tab, calcula la diferencia de posición/tamaño
                    (técnica FLIP) y la anima con física spring */}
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

      {/* Grid de productos con transición animada entre categorías
          AnimatePresence mode="wait" asegura que la animación de salida termine
          antes de que empiece la entrada de la nueva categoría.
          El key={activeCategory} fuerza a React a desmontar/remontar el grid */}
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
              {/* Tarjeta de producto con shared element transition
                  layoutId={`card-${item.id}`} permite que esta tarjeta se transforme
                  en el modal cuando se hace click (shared element transition) */}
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

                {/* Notas de cata como chips */}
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

      {/* Modal de detalle del producto
          Solo se monta si selectedItem no es null.
          Usa AnimatePresence para animar entrada/salida del overlay */}
      <AnimatePresence>
        {selectedItem && (
          // Overlay del modal (click fuera cierra)
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedItem(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/80 p-6 backdrop-blur-sm"
          >
            {/* Contenido del modal con shared element transition
                El layoutId compartido con la tarjeta permite que Framer Motion
                interpole posición, tamaño y border-radius entre ambos */}
            <motion.div
              layoutId={`card-${selectedItem.id}`}
              onClick={(e) => e.stopPropagation()} // Evita que click en contenido cierre el modal
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-crema/15 bg-roast p-6 text-crema shadow-2xl sm:p-8"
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

              {/* Notas de cata en el modal */}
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

              {/* Selectores de configuración (solo para bebidas, no pastelería) */}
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

              {/* Footer del modal con precio y botón de añadir al carrito */}
              <div className="mt-8 flex items-center justify-between border-t border-crema/10 pt-6">
                <span className="font-serif text-3xl tabular-nums">
                  {selectedItem.price.toFixed(2)} €
                </span>
                <button
                  type="button"
                  onClick={() => {
                    // Añadir al carrito, mostrar notificación y cerrar modal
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

      {/* Imagen editorial con efecto reveal animado + distorsión líquida WebGL */}
      <ImageReveal className="mt-16 aspect-[4/3] w-full rounded-2xl md:aspect-[21/9]">
        <LiquidImage
          src={encodeURI("/café artesanal-06.png")}
          alt="Extracción de café de especialidad en Cafetto"
        />
      </ImageReveal>
    </section>
  );
}