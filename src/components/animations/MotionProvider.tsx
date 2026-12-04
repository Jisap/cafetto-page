"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Proveedor global de configuración de Framer Motion.
 *
 * @description
 * Envuelve la aplicación con `MotionConfig` para aplicar configuraciones globales
 * a TODAS las animaciones de Framer Motion en la app, sin necesidad de pasarlas
 * manualmente a cada componente que use `motion.div` o `AnimatePresence`.
 *
 * @reducedMotion
 * El valor `"user"` indica que Framer Motion debe respetar automáticamente la
 * preferencia del sistema operativo `prefers-reduced-motion: reduce`.
 *
 * Cuando un usuario tiene activada esta preferencia (por razones de accesibilidad,
 * como vestibular disorders o epilepsia), Framer Motion:
 * - Desactiva las animaciones de entrada/salida (initial/animate/exit).
 * - Mantiene las transiciones instantáneas (sin easing ni duración).
 * - Respeta `layoutId` pero sin interpolar posición/tamaño (snap inmediato).
 *
 * Otros valores posibles de `reducedMotion`:
 * - `"user"` (usado aquí): respeta la preferencia del SO.
 * - `"always"`: siempre desactiva animaciones, incluso si el usuario no lo pide.
 * - `"never"`: ignora la preferencia del SO (NO recomendado, rompe accesibilidad).
 *
 * @placement
 * Debe montarse en el layout raíz (layout.tsx) lo más arriba posible en el árbol,
 * idealmente por encima de cualquier componente que use animaciones de Motion.
 *
 * @example
 * ```tsx
 * // app/layout.tsx
 * import { MotionProvider } from "@/components/providers/MotionProvider";
 * import { CartProvider } from "@/lib/cart-context";
 *
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         <MotionProvider>
 *           <CartProvider>
 *             {children}
 *           </CartProvider>
 *         </MotionProvider>
 *       </body>
 *     </html>
 *   );
 * }
 * ```
 *
 * @a11y
 * Esta configuración es OBLIGATORIA para cumplir con WCAG 2.1 Success Criterion 2.3.3
 * (Animation from Interactions), que requiere que las animaciones puedan ser desactivadas
 * por el usuario a nivel de sistema.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
