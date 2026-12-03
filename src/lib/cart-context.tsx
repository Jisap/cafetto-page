"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { MenuItem } from "@/lib/menu-data";

/**
 * Item del carrito: extiende MenuItem añadiendo la cantidad seleccionada.
 * Usamos composición (extensión) en lugar de un tipo separado para mantener
 * la compatibilidad con todas las funciones que ya trabajan con MenuItem
 * (como el toast de notificación o el modal de detalle).
 */
interface CartItem extends MenuItem {
  quantity: number;
}

/**
 * Forma del contexto expuesto a los consumidores.
 * Separamos los datos (items, isOpen) de las acciones (addItem, removeItem, etc.)
 * siguiendo el patrón clásico de estado + dispatch, aunque aquí todo vive en un
 * mismo objeto por simplicidad.
 */
interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  addItem: (item: MenuItem) => void;
  removeItem: (id: string) => void;
  openCart: () => void;
  closeCart: () => void;
}

// Contexto inicializado en null para poder detectar uso incorrecto del hook.
// Si lo inicializáramos con un valor por defecto (ej: { items: [] }), los errores
// de "olvidar envolver con <CartProvider>" pasarían silenciosamente.
const CartContext = createContext<CartContextValue | null>(null);

/**
 * Proveedor del carrito de compras.
 *
 * @description
 * Gestiona el estado global del carrito mediante React Context + useState.
 * Está diseñado para montarse en el layout raíz de la aplicación, de modo que
 * cualquier componente (header, modal de producto, página de checkout) pueda
 * acceder al carrito sin necesidad de prop drilling.
 *
 * @limitations
 * - El estado vive SOLO en memoria. Si el usuario recarga la página, el carrito
 *   se vacía. Para persistencia habría que añadir localStorage o un backend.
 * - No hay método `updateQuantity` para decrementar desde la UI del carrito.
 *   `removeItem` elimina el producto por completo.
 *
 * @usage
 * ```tsx
 * // layout.tsx
 * <CartProvider>
 *   <Header />
 *   {children}
 *   <CartDrawer />
 * </CartProvider>
 * ```
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  /**
   * Añade un item al carrito.
   *
   * @description
   * Si el item ya existe (mismo id), incrementa su cantidad en lugar de duplicarlo.
   * Usa la forma funcional de setState `(prev) => ...` para evitar race conditions
   * cuando se hacen múltiples adds en rápida sucesión (ej: doble click en el botón).
   *
   * @sideEffect Abre el drawer del carrito automáticamente para dar feedback visual
   * inmediato al usuario ("sí, tu producto se añadió").
   */
  const addItem = (item: MenuItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        // Item ya existe: mapeamos y solo modificamos el quantity del matching
        return prev.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      // Item nuevo: lo añadimos con quantity = 1
      return [...prev, { ...item, quantity: 1 }];
    });
    // Feedback visual inmediato: abrimos el drawer para que el usuario vea su pedido
    setIsOpen(true);
  };

  /**
   * Elimina completamente un item del carrito por su id.
   *
   * @note
   * No hay forma de "decrementar" desde aquí. Si se necesita esa funcionalidad
   * (ej: botón "-" en el drawer), habría que añadir un `updateQuantity(id, delta)`.
   */
  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        addItem,
        removeItem,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

/**
 * Hook para consumir el contexto del carrito.
 *
 * @description
 * Envoltorio seguro sobre `useContext(CartContext)` que lanza un error descriptivo
 * si se usa fuera de un `<CartProvider>`. Esto convierte un bug silencioso
 * (recibir `null` y crashear más tarde con "Cannot read property of null")
 * en un fallo inmediato y fácil de depurar en desarrollo.
 *
 * @throws {Error} Si el hook se usa sin un <CartProvider> ancestro.
 *
 * @example
 * ```tsx
 * function CartIcon() {
 *   const { items, openCart } = useCart();
 *   return <button onClick={openCart}>{items.length} items</button>;
 * }
 * ```
 */
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside <CartProvider>");
  }
  return ctx;
}