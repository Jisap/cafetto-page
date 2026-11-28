"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Lenis from "lenis";

/**
 * Contexto que expone la instancia de Lenis a toda la aplicación.
 *
 * @description
 * Al almacenar la instancia en contexto, cualquier componente hijo puede
 * consumirla sin necesidad de prop-drilling. Esto es especialmente útil
 * para anchors de la Navbar, botones CTA y cualquier elemento que necesite
 * navegar suavemente a una sección sin provocar el salto brusco del navegador.
 *
 * Patrón de uso: consumir via el hook `useLenis` (ver debajo).
 */
const LenisContext = createContext<Lenis | null>(null);

/**
 * Hook para acceder a la instancia de Lenis desde cualquier componente hijo.
 * Devuelve `null` si Lenis no está activo (prefers-reduced-motion, SSR, etc.).
 */
export function useLenis() {
  return useContext(LenisContext);
}

interface SmoothScrollProviderProps {
  /** Los componentes hijos que serán envueltos por el contexto de scroll suave */
  children: ReactNode;
}

/**
 * Proveedor global de smooth scroll utilizando la librería Lenis.
 *
 * @description
 * Intercepta el scroll nativo del navegador y lo reemplaza por una interpolación
 * suave basada en `requestAnimationFrame`. Esto elimina la sensación de "saltos"
 * del scroll por defecto y proporciona una experiencia de navegación premium.
 *
 * Características clave:
 * 1. **Accesibilidad primero**: Se desactiva automáticamente si el usuario tiene
 *    activada la preferencia de movimiento reducido en su sistema operativo.
 * 2. **Instancia en contexto**: La instancia de Lenis se expone vía `LenisContext`
 *    para que los anchors y botones internos usen `lenis.scrollTo()` en lugar
 *    del salto brusco del navegador nativo.
 * 3. **Sincronización con el Paint Cycle**: Usa un loop de `requestAnimationFrame`
 *    dedicado para garantizar que el cálculo del scroll esté perfectamente
 *    sincronizado con el refresco de pantalla del navegador (evita jank/tearing).
 * 4. **Limpieza robusta**: Cancela el frame y destruye la instancia de Lenis en
 *    el unmount, previniendo fugas de memoria y comportamientos duplicados en
 *    React Strict Mode o Hot Module Replacement (HMR).
 *
 * @remarks
 * **Integración con GSAP ScrollTrigger**: Si vas a usar animaciones al hacer scroll,
 * es crucial conectar Lenis con GSAP para que los triggers se actualicen correctamente.
 * Puedes hacerlo añadiendo esto dentro del `useEffect` después de crear `lenisInstance`:
 *
 * @example
 * // gsap.registerPlugin(ScrollTrigger);
 * // lenisInstance.on('scroll', ScrollTrigger.update);
 * // gsap.ticker.add((time) => { lenisInstance.raf(time * 1000); });
 * // gsap.ticker.lagSmoothing(0);
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    // 1. Accesibilidad: Respetar la preferencia del usuario por movimiento reducido.
    // Si está activada, salimos temprano y el scroll nativo del navegador toma el control.
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    // 2. Inicialización de Lenis con configuración "premium"
    const lenisInstance = new Lenis({
      duration: 1.2, // Duración de la interpolación en segundos. >1.0 se siente más "pesado" y elegante.
      // Función de easing personalizada (easeOutExpo de Robert Penner).
      // Proporciona un inicio rápido y una desaceleración muy suave y natural al final.
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true, // Habilita el suavizado para la rueda del ratón (desktop).
      // touchMultiplier: 2, // (Opcional) Aumenta la sensibilidad del scroll táctil en móviles si se requiere.
    });

    // 3. Publicar la instancia en el contexto para que los componentes hijos puedan
    // usarla sin prop-drilling (via `useLenis` o `useSmoothScrollTo`).
    setLenis(lenisInstance);

    let rafId = 0;

    // 4. Loop de animación: Vincula el cálculo de Lenis al ciclo de pintura del navegador.
    // Esto es más eficiente y estable que depender solo de eventos de scroll nativos.
    function raf(time: number) {
      lenisInstance.raf(time);
      rafId = requestAnimationFrame(raf);
    }

    // Iniciar el loop
    rafId = requestAnimationFrame(raf);

    // 5. Cleanup: Función de limpieza esencial para React.
    // Se ejecuta al desmontar el componente o antes de re-ejecutar el efecto.
    return () => {
      cancelAnimationFrame(rafId); // Detiene el loop de animación
      lenisInstance.destroy(); // Elimina event listeners internos y restaura el scroll nativo
      setLenis(null); // Limpia el contexto para evitar referencias obsoletas
    };
  }, []); // Array vacío: solo se inicializa una vez al montar el componente

  return (
    <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>
  );
}
