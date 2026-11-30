"use client";

import { useRef } from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { useCart } from "@/lib/cart-context";

/**
 * Panel lateral de carrito con AnimatePresence y drag-to-close.
 *
 * @description
 * Tres conceptos de Framer Motion en acción:
 *
 * 1. **AnimatePresence**: Permite que un componente tenga animación de salida
 *    (`exit`) antes de ser eliminado del DOM. Sin él, el panel desaparecería
 *    instantáneamente. Siempre rodea elementos que pueden montarse/desmontarse.
 *
 * 2. **drag="x"**: Habilita arrastre horizontal en el panel. `dragConstraints`
 *    limita el movimiento: solo permite arrastrarlo a la derecha (0 → ∞).
 *    `dragElastic: 0.2` añade resistencia al arrastrar más allá del límite.
 *
 * 3. **onDragEnd**: Cuando el usuario suelta, comprobamos si ha arrastrado
 *    más de 120px o supera 400px/s de velocidad: si es así, cerramos.
 *    La animación de exit (`x: "100%"`) completa la ilusión.
 *
 * 4. **staggerChildren**: Las filas del carrito entran en cascada con un delay
 *    progresivo mediante `staggerChildren` en las variantes del contenedor.
 */

const DRAWER_VARIANTS: Variants = {
  hidden: { x: "100%" },
  visible: {
    x: "0%",
    transition: { type: "spring", stiffness: 320, damping: 36 },
  },
  exit: {
    x: "100%",
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  },
};

const LIST_VARIANTS: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.07, delayChildren: 0.15 },
  },
};

const ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0, x: 24 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
};

export function CartDrawer() {
  const { items, isOpen, closeCart, removeItem } = useCart();
  const dragStartX = useRef(0);

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop con fade */}
          <motion.div
            key="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-40 bg-espresso/50 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Panel lateral */}
          <motion.aside
            key="cart-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Carrito de pedido"
            variants={DRAWER_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            drag="x"
            dragConstraints={{ left: 0 }} // solo se puede arrastrar a la derecha
            dragElastic={{ left: 0, right: 0.2 }}
            onDragStart={(_, info) => {
              dragStartX.current = info.point.x;
            }}
            onDragEnd={(_, info) => {
              const draggedFarEnough = info.offset.x > 120;
              const flingFastEnough = info.velocity.x > 400;
              if (draggedFarEnough || flingFastEnough) closeCart();
            }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-espresso text-crema shadow-2xl"
          >
            {/* Cabecera */}
            <div className="flex items-center justify-between border-b border-crema/10 px-6 py-5">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-caramel">
                  Tu pedido
                </p>
                <p className="mt-0.5 font-serif text-2xl italic">
                  {items.length === 0
                    ? "Vacío"
                    : `${items.reduce((s, i) => s + i.quantity, 0)} producto${items.reduce((s, i) => s + i.quantity, 0) !== 1 ? "s" : ""}`}
                </p>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="rounded-full border border-crema/20 p-2 transition-colors hover:border-crema/60"
                aria-label="Cerrar carrito"
              >
                <span className="font-mono text-xs text-crema/70">✕</span>
              </button>
            </div>

            {/* Lista de productos con stagger */}
            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                <span className="font-serif text-5xl italic text-crema/20">
                  ∅
                </span>
                <p className="font-mono text-xs uppercase tracking-widest text-crema/40">
                  Añade algo de la carta
                </p>
              </div>
            ) : (
              <motion.ul
                variants={LIST_VARIANTS}
                initial="hidden"
                animate="visible"
                className="flex-1 overflow-y-auto px-6 py-4"
              >
                {items.map((item) => (
                  <motion.li
                    key={item.id}
                    variants={ITEM_VARIANTS}
                    className="flex items-start justify-between gap-4 border-b border-crema/10 py-4 last:border-0"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-lg italic leading-tight text-crema">
                        {item.name}
                      </p>
                      <p className="mt-1 font-mono text-xs text-crema/50">
                        {item.origin}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="font-mono text-sm tabular-nums text-crema">
                        {(item.price * item.quantity).toFixed(2)} €
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-crema/40">
                          ×{item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="rounded-full border border-crema/20 px-2 py-0.5 font-mono text-[10px] text-crema/50 transition-colors hover:border-crema/60 hover:text-crema"
                          aria-label={`Eliminar ${item.name}`}
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </motion.ul>
            )}

            {/* Footer con total */}
            {items.length > 0 && (
              <div className="border-t border-crema/10 px-6 py-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-widest text-crema/60">
                    Total
                  </span>
                  <span className="font-serif text-3xl tabular-nums">
                    {total.toFixed(2)} €
                  </span>
                </div>
                <button
                  type="button"
                  className="mt-4 w-full rounded-full bg-caramel py-4 font-mono text-xs uppercase tracking-widest text-espresso transition-colors hover:bg-latte"
                >
                  Confirmar pedido
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
