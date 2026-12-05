# 06 · Experiencia global

> Todo lo que envuelve a las secciones y define la sensación de la página: preloader, scroll suave, cambio de tema, navegación, footer, progreso, grano, cursor y transiciones de ruta.

---

## Ficha rápida

| Sistema | Archivo |
| --- | --- |
| Layout raíz | `src/app/layout.tsx` |
| Transición de página | `src/app/template.tsx` |
| Config de Motion | `src/components/animations/MotionProvider.tsx` |
| Preloader | `src/components/animations/Preloader.tsx` |
| Smooth scroll | `src/components/animations/SmoothScrollProvider.tsx` |
| Tema por sección | `src/components/animations/SectionThemeTrigger.tsx` |
| Navbar | `src/components/ui/Navbar.tsx` |
| Footer | `src/components/ui/Footer.tsx` |
| Progreso | `src/components/ui/ScrollProgressBar.tsx` |
| Grano | `src/components/ui/NoiseOverlay.tsx` |
| Cursor | `src/components/ui/CustomCursor.tsx` |
| Hook de scroll | `src/hooks/useSmoothScrollTo.ts` |
| Hook SSR | `src/hooks/useIsomorphicLayoutEffect.ts` |

---

## 1. Composición del layout raíz

```tsx
<html lang="es" className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}>
  <body className="min-h-full flex flex-col bg-crema text-espresso selection:bg-caramel/20 selection:text-espresso">
    <MotionProvider>
      <CartProvider>
        <ToastProvider>
          <NoiseOverlay />
          <ScrollProgressBar />
          <CustomCursor />
          <Preloader />
          <Navbar />
          <CartDrawer />
          <SmoothScrollProvider>
            <div className="relative z-10 flex flex-1 flex-col bg-background">
              {children}
            </div>
            <Footer />
          </SmoothScrollProvider>
        </ToastProvider>
      </CartProvider>
    </MotionProvider>
  </body>
</html>
```

### 1.1 Orden y jerarquía

| Nivel | Provider / capa | Motivo del orden |
| --- | --- | --- |
| 1 | `MotionProvider` | Debe envolver todo lo que use Motion |
| 2 | `CartProvider` | Estado global accesible desde la Carta y el Drawer |
| 3 | `ToastProvider` | La Carta lo usa al añadir productos |
| 4 | Capas globales | No dependen del scroll de la página |
| 5 | `SmoothScrollProvider` | Envuelve contenido y footer para que los anchors funcionen |
| 6 | Contenido + Footer | El footer queda dentro del proveedor de scroll |

### 1.2 Mapa de `z-index`

| z-index | Elemento |
| --- | --- |
| `-10` | Grano del Hero |
| `0` | Canvas 3D del Hero |
| `10` | Contenedor de contenido (`relative z-10`) |
| `30` | `NoiseOverlay` |
| `40` | Navbar, backdrop del carrito |
| `50` | Preloader, cursor, barra de progreso, toasts, drawer, modal |

Hay varias capas en `z-50`. No colisionan en el uso normal porque:

- El **preloader** desaparece antes de que el usuario interactúe.
- El **cursor** y la **barra de progreso** son `pointer-events-none`.
- El **drawer** y el **modal** no suelen abrirse a la vez; el toast convive con ambos.

Aun así, es un punto a revisar si se añaden nuevas capas modales.

### 1.3 Tipografías

```tsx
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});
```

`next/font` genera variables CSS que Tailwind consume desde `@theme inline`. Evita FOUT y peticiones a Google Fonts en runtime.

### 1.4 `next.config.ts`

```ts
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};
```

- `cacheComponents` y `partialPrefetching`: modelos de caché y prefetch de Next 16.
- Turbopack procesa el CSS con el loader oficial de Tailwind v4.

---

## 2. `MotionProvider`

```tsx
import { MotionConfig } from "motion/react";

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
```

`reducedMotion="user"` hace que **todas** las animaciones declarativas de Motion respeten `prefers-reduced-motion`:

- Se desactivan `initial`/`animate`/`exit`.
- Las transiciones se vuelven instantáneas.
- `layoutId` sigue funcionando, pero sin interpolar posición/tamaño.

Es una sola línea que cubre Carta, FAQs, Toasts, Drawer, Selectores y transiciones de página. **No cubre GSAP**: los componentes GSAP comprueban la preferencia manualmente.

---

## 3. Preloader

### 3.1 Timeline

```tsx
const ctx = gsap.context(() => {
  const counter = { value: 0 };

  const tl = gsap.timeline({ onComplete: () => setIsDone(true) });

  tl.fromTo(brandRef.current,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }
    )
    .to(counter, {
      value: 100,
      duration: 1.4,
      ease: "power2.inOut",
      onUpdate: () => {
        if (counterRef.current) {
          counterRef.current.textContent = `${Math.round(counter.value)}%`;
        }
      },
    }, "-=0.2")
    .to(brandRef.current, {
      y: -20, opacity: 0, duration: 0.4, ease: "power2.in",
    })
    .to(containerRef.current, {
      clipPath: "inset(0% 0% 100% 0%)",
      duration: 0.9,
      ease: "power4.inOut",
    }, "-=0.15");
}, containerRef);

return () => ctx.revert();
```

### 3.2 Cronología

| Paso | Inicio | Duración | Fin |
| --- | --- | --- | --- |
| Entrada de marca | 0,00 s | 0,60 s | 0,60 s |
| Contador | 0,40 s (`-=0.2`) | 1,40 s | 1,80 s |
| Salida de marca | 1,80 s | 0,40 s | 2,20 s |
| Cortina | 2,05 s (`-=0.15`) | 0,90 s | 2,95 s |

Los `TextReveal` del Hero arrancan en `2.1 s` y `2.45 s`, coordinados con la apertura de la cortina.

### 3.3 Contador sin re-renders

El contador **no usa `useState`**. Anima un objeto JS plano y muta el DOM directamente:

```tsx
const counter = { value: 0 };

onUpdate: () => {
  counterRef.current.textContent = `${Math.round(counter.value)}%`;
}
```

Si se usara `useState`, habría ~100 renders de React durante 1,4 s. La mutación directa es mucho más barata y no compite con el resto de animaciones.

### 3.4 `tabular-nums`

```tsx
<span ref={counterRef} className="font-serif text-5xl tabular-nums text-crema md:text-7xl">
  0%
</span>
```

Sin `tabular-nums`, los dígitos tienen anchos distintos y el contador “tiembla” horizontalmente. Con la clase, todos los números ocupan el mismo ancho.

### 3.5 Cortina con `clip-path`

```tsx
<div
  ref={containerRef}
  style={{ clipPath: "inset(0% 0% 0% 0%)" }}
  className="fixed inset-0 z-50 ... bg-espresso"
>
```

La animación final:

```tsx
clipPath: "inset(0% 0% 100% 0%)"
```

`inset(top right bottom left)` con `100%` en `bottom` recorta toda la parte inferior: el contenedor se oculta hacia arriba como una cortina.

### 3.6 Accesibilidad y cleanup

- `aria-hidden="true"`: es transicional, no aporta información.
- `prefers-reduced-motion`: `setIsDone(true)` y no se monta la animación.
- `gsap.context(..., containerRef)`: cleanup seguro.
- Se desmonta por completo al terminar (`if (isDone) return null`), liberando el DOM.

---

## 4. Smooth scroll con Lenis

### 4.1 Inicialización

```tsx
const lenisInstance = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});
```

| Opción | Valor | Efecto |
| --- | --- | --- |
| `duration` | 1.2 s | Interpolación “pesada” y elegante |
| `easing` | easeOutExpo | Arranque rápido y desaceleración muy suave |
| `smoothWheel` | `true` | Suaviza la rueda del ratón en desktop |

### 4.2 Integración con GSAP ScrollTrigger

```tsx
lenisInstance.on("scroll", ScrollTrigger.update);

const tickerCallback = (time: number) => {
  lenisInstance.raf(time * 1000);
};

gsap.ticker.add(tickerCallback);
gsap.ticker.lagSmoothing(0);

ScrollTrigger.refresh();
```

- `ScrollTrigger.update` se ejecuta en cada evento de Lenis.
- `gsap.ticker` es el único loop de animación: no hay un `requestAnimationFrame` propio compitiendo.
- `time * 1000` convierte segundos (GSAP) a milisegundos (Lenis).
- `lagSmoothing(0)` evita que GSAP introduzca frames artificiales que desincronicen el parallax.
- `ScrollTrigger.refresh()` recalcula posiciones tras tomar el control del scroll.

### 4.3 Refresh tras fuentes y cambios de altura

```tsx
let refreshTimer: ReturnType<typeof setTimeout> | undefined;

const scheduleRefresh = () => {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 150);
};

document.fonts?.ready.then(scheduleRefresh);

const resizeObserver = new ResizeObserver(scheduleRefresh);
resizeObserver.observe(document.body);
```

- **Fuentes:** Instrument Serif cambia alturas de línea respecto al fallback; sin refresh, los triggers quedarían desalineados.
- **Altura del body:** imágenes lazy, acordeones o cambios de contenido alteran las posiciones.
- **Debounce de 150 ms:** agrupa múltiples cambios en un solo refresh.

### 4.4 Contexto y hook

```tsx
const LenisContext = createContext<Lenis | null>(null);

export function useLenis() {
  return useContext(LenisContext);
}
```

`useSmoothScrollTo` abstrae el uso:

```tsx
const scrollTo = useCallback(
  (target: string | HTMLElement | number, offset = 0) => {
    if (lenis) {
      lenis.scrollTo(target, { offset });
    } else if (typeof target === "string") {
      const el = document.querySelector(target);
      el?.scrollIntoView({ behavior: "smooth" });
    }
  },
  [lenis]
);
```

- Con Lenis: usa su easing y duración.
- Sin Lenis (reduced motion, SSR, fallo): fallback nativo.
- El fallback **no aplica `offset`**; es una limitación menor para navbars fijas.

### 4.5 Reduced motion y cleanup

```tsx
const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

if (prefersReducedMotion) return;
```

Con reduced motion, Lenis no se inicializa y el scroll nativo toma el control. El contexto queda en `null`.

Cleanup:

```tsx
return () => {
  clearTimeout(refreshTimer);
  resizeObserver.disconnect();
  gsap.ticker.remove(tickerCallback);
  lenisInstance.destroy();
  setLenis(null);
  void rafId;
};
```

`rafId` es una variable residual (`const rafId = 0`) que ya no se usa; el `void rafId` solo silencia el lint. Se podría eliminar.

---

## 5. Cambio de tema por sección

### 5.1 Uso en la página

```tsx
<SectionThemeTrigger bg="#f6f1ea" fg="#1c1512">
  <HeroSection />
  <HistoriaSection />
  <InfiniteMarquee />
  <OrigenesSection />
</SectionThemeTrigger>

<SectionThemeTrigger bg="#1c1512" fg="#f6f1ea">
  <CartaSection />
</SectionThemeTrigger>

<SectionThemeTrigger bg="#f6f1ea" fg="#1c1512">
  <FaqSection />
</SectionThemeTrigger>
```

### 5.2 Animación de custom properties

```tsx
gsap.to(document.documentElement, {
  "--background": bg,
  "--foreground": fg,
  duration: 0.75,
  ease: "power2.out",
  overwrite: "auto",
});
```

El `body` usa:

```css
body {
  background-color: var(--background);
  color: var(--foreground);
}
```

Al animar las variables en `:root`, el cambio se propaga a todo el documento. No hay que cambiar clases ni re-renderizar componentes.

### 5.3 Disparadores

```tsx
ScrollTrigger.create({
  trigger: el,
  start: "top 55%",
  end: "bottom 45%",
  onEnter: applyTheme,
  onEnterBack: applyTheme,
});
```

- `onEnter`: al bajar y entrar en la sección.
- `onEnterBack`: al subir y volver a entrar.
- `start`/`end`: la sección domina el centro del viewport.
- `overwrite: "auto"`: si se cruzan dos secciones rápido, la animación anterior se cancela.

### 5.4 Reduced motion

```tsx
if (prefersReducedMotion) {
  document.documentElement.style.setProperty("--background", bg);
  document.documentElement.style.setProperty("--foreground", fg);
  return;
}
```

Sin animación, el tema cambia de forma instantánea.

---

## 6. Navbar auto-ocultable

### 6.1 Lógica

```tsx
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
```

| Detalle | Motivo |
| --- | --- |
| `currentScrollY > 80` | Evita ocultarse por micro-movimientos en la parte superior |
| `currentScrollY > lastScrollY` | Solo oculta al bajar |
| `shouldHide !== isHidden` | Solo anima cuando cambia el estado real |
| `yPercent: -100` | Lo saca completamente hacia arriba |
| `overwrite: "auto"` | Cancela animaciones en curso si se invierte la dirección |
| `{ passive: true }` | No bloquea el scroll |

### 6.2 Estado sin `useState`

La visibilidad vive en variables locales dentro del `useEffect`. No hay re-renders del componente por cada evento de scroll. La mutación del DOM la hace GSAP.

### 6.3 Anchors con Lenis

```tsx
const scrollTo = useSmoothScrollTo();

const handleAnchorClick = (e, href) => {
  e.preventDefault();
  scrollTo(href, -80);
};
```

El offset `-80` compensa la altura de la navbar fija (`h-16` = 64 px + margen). Sin él, la sección quedaría parcialmente oculta detrás de la barra.

### 6.4 Estilo

```tsx
className="fixed inset-x-0 top-0 z-40 border-b border-espresso/10 bg-crema/80 backdrop-blur-md"
```

`bg-crema/80` + `backdrop-blur-md` produce el efecto de vidrio. El navbar es fijo y está fuera del contenedor de scroll suave.

### 6.5 Reduced motion (pendiente)

`Navbar` **no** comprueba `prefers-reduced-motion`; la animación de ocultar/mostrar sigue activa. Es una mejora pendiente: bastaría con aplicar `yPercent` sin transición o desactivar el hide.

---

## 7. Footer con reveal tipo cortina

### 7.1 Estructura

```tsx
<footer
  className="relative h-[440px] bg-espresso text-crema"
  style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
>
  <div className="fixed inset-x-0 bottom-0 h-[440px]">
    ...
  </div>
</footer>
```

### 7.2 Cómo funciona

1. El **footer exterior** es `relative` y tiene una altura fija (`440px`). Reserva el espacio en el flujo del documento.
2. El **hijo interior** es `fixed bottom-0`, por lo que siempre está anclado al borde inferior del viewport.
3. El `clip-path` del footer exterior recorta a sus descendientes (incluido el `fixed`) al área del propio footer.
4. Mientras el footer no ha entrado en pantalla, su área de recorte está fuera del viewport y el contenido fijo no se ve.
5. Al hacer scroll, el área del footer entra en pantalla y va revelando el contenido que ya estaba fijo detrás.

El resultado es un efecto de “cortina” o footer sticky, pero sin `position: sticky`.

### 7.3 Por qué no se usa `position: sticky`

El `body` tiene `overflow-x: hidden`:

```css
body {
  overflow-x: hidden;
}
```

Ese `overflow-x` convierte al body en un contenedor de scroll y puede romper `position: sticky` en muchos navegadores. El truco de `fixed` + `clip-path` evita ese problema y funciona con layouts que recortan el eje X.

### 7.4 Detalles

- La altura del hijo debe coincidir con la del footer (`440px`).
- `clip-path` crea un contexto de contención para descendientes fijos, lo que hace que el recorte funcione.
- Los enlaces usan `next/link` para navegación client-side.
- El grid de tres columnas se apila en móvil.

**Limitación:** la altura fija de `440px` no se adapta automáticamente al contenido. Si el texto crece (traducciones, más enlaces), hay que ajustar la altura en ambos sitios.

---

## 8. Barra de progreso de scroll

```tsx
const { scrollYProgress } = useScroll();
const scaleX = useSpring(scrollYProgress, {
  stiffness: 180,
  damping: 28,
  restDelta: 0.001,
});

<motion.div
  aria-hidden="true"
  style={{ scaleX }}
  className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-caramel"
/>
```

| Técnica | Motivo |
| --- | --- |
| `scrollYProgress` | MotionValue de 0 a 1, sin re-renders |
| `useSpring` | Suaviza los saltos de rueda y arrastre |
| `scaleX` | Propiedad compuesta por GPU; `width` provocaría layout |
| `origin-left` | Crece de izquierda a derecha |
| `h-[2px]` | Sutil, no distrae |
| `pointer-events-none` | No bloquea clics |
| `aria-hidden` | Decorativo |

`stiffness: 180` y `damping: 28` dan una respuesta ágil sin rebote visible. `restDelta: 0.001` asegura que llegue al 100 % y no se quede en 0.99.

---

## 9. Grano global

```tsx
<div
  aria-hidden="true"
  className="pointer-events-none fixed inset-0 z-30 opacity-[0.035] mix-blend-overlay"
  style={{
    backgroundImage: `url("data:image/svg+xml,...feTurbulence...")`,
    backgroundSize: "180px 180px",
  }}
/>
```

| Técnica | Efecto |
| --- | --- |
| `feTurbulence` + `fractalNoise` | Ruido orgánico, no digital |
| `baseFrequency="0.85"` | Grano fino y denso |
| `numOctaves="3"` | Capas de detalle |
| `stitchTiles="stitch"` | Evita costuras al repetir el tile |
| `mix-blend-overlay` | Aclara claros y oscurece oscuros; grano de película real |
| `opacity-[0.035]` | Solo perceptible de forma subconsciente |
| Data URI | Cero peticiones HTTP |
| `pointer-events-none` | No intercepta interacción |

El Hero añade su propia capa de grano con parallax, independiente de esta.

---

## 10. Cursor contextual

### 10.1 Seguimiento con `quickTo`

```tsx
const xTo = gsap.quickTo(el, "x", { duration: 0.22, ease: "power3.out" });
const yTo = gsap.quickTo(el, "y", { duration: 0.22, ease: "power3.out" });

const handleMouseMove = (e: MouseEvent) => {
  setIsVisible(true);
  xTo(e.clientX);
  yTo(e.clientY);
};
```

- `duration: 0.22` produce un lag orgánico: el cursor tiene “peso”.
- `quickTo` evita crear tweens por cada movimiento.
- Las coordenadas no pasan por estado de React.

### 10.2 Delegación de eventos

```tsx
const handleMouseOver = (e: MouseEvent) => {
  const target = (e.target as HTMLElement | null)?.closest("[data-cursor]");
  if (target) setLabel(target.getAttribute("data-cursor"));
};
```

- Un solo listener en `document`, no uno por elemento.
- `.closest()` sube por el DOM desde el nodo hovered, así funciona aunque el ratón esté sobre un `<h3>` o `<p>` hijo.
- Cualquier componente declara `data-cursor="Texto"` sin acoplarse al cursor.

Usos actuales:

| Archivo | Valor | Elemento |
| --- | --- | --- |
| `OrigenesSection` | `"Explorar"` | Tarjetas de país |
| `CartaSection` | `"Ver"` | Tarjetas de producto |
| `LiquidImage` | `"Ondular"` | Imagen WebGL |

### 10.3 Morphing

```tsx
className={`... rounded-full transition-[width,height,background-color,opacity] duration-300 ease-expo-out ${
  isVisible ? "opacity-100" : "opacity-0"
} ${
  label
    ? "flex h-20 w-20 items-center justify-center bg-caramel text-crema shadow-lg"
    : "h-3.5 w-3.5 bg-espresso/80 mix-blend-difference"
}`}
```

- Estado base: punto pequeño con `mix-blend-difference`.
- Estado con etiqueta: círculo grande caramel con texto.
- La transición CSS interpola tamaño, color y opacidad.
- `-translate-x-1/2 -translate-y-1/2` centra el cursor en las coordenadas del ratón.
- `pointer-events-none` evita interceptar clics.
- `aria-hidden="true"` por ser decorativo.

### 10.4 Desactivación

```tsx
const isTouch = window.matchMedia("(pointer: coarse)").matches;
if (prefersReducedMotion || isTouch) return;
```

- Táctil: no hay puntero que seguir.
- Reduced motion: se elimina el lag y el morphing.

**Nota:** el componente no oculta el cursor nativo (`cursor: none` no se aplica). Es un overlay que acompaña al puntero del sistema. Si se quisiera sustituirlo por completo, habría que añadir `cursor-none` al body y revisar la accesibilidad.

---

## 11. Transición de página

```tsx
"use client";

import { motion } from "motion/react";

export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-1 flex-col"
    >
      {children}
    </motion.div>
  );
}
```

`template.tsx` se remonta en cada navegación, a diferencia de `layout.tsx`. Eso permite animar la entrada de cada ruta sin duplicar la estructura global. La curva `[0.22, 1, 0.36, 1]` es la misma que usa la Carta.

---

## 12. Accesibilidad global

| Aspecto | Implementación |
| --- | --- |
| Movimiento reducido | MotionConfig + comprobaciones manuales en GSAP |
| Scroll suave | Se desactiva con reduced motion |
| Preloader | `aria-hidden`, se salta con reduced motion |
| Grano | `aria-hidden`, `pointer-events-none` |
| Progreso | `aria-hidden`, `pointer-events-none` |
| Cursor | `aria-hidden`, `pointer-events-none` |
| Navbar | `<header>`, `<nav>`, enlaces reales |
| Footer | `<footer>`, enlaces reales |
| Tema | Cambia colores globales; el contraste debe revisarse por sección |
| Foco | Los overlays no atrapan el foco (pendiente global) |

### 12.1 Temas y contraste

`SectionThemeTrigger` cambia `--background` y `--foreground`, pero muchas secciones usan colores fijos (`text-espresso`, `text-crema`, etc.). El cambio de variables afecta al `body`, no a todos los textos. Hay que comprobar el contraste de cada sección con su par de colores; el diseño actual lo hace declarando colores explícitos en cada bloque.

---

## 13. Rendimiento global

| Técnica | Beneficio |
| --- | --- |
| Un solo ticker (GSAP) | Lenis y ScrollTrigger comparten loop |
| `passive: true` en scroll | No bloquea el hilo principal |
| `quickTo` | Sin tweens nuevos por `mousemove` |
| Mutación directa del DOM | Preloader y Navbar sin re-renders |
| `scaleX` en progreso | Sin layout |
| SVG inline para grano | Sin peticiones |
| `next/font` | Sin FOIT/FOUT ni requests externas |
| `clip-path` | Reveals compositables |
| Debounce de refresh | Evita múltiples `ScrollTrigger.refresh()` |
| `will-change` acotado | Capas GPU solo donde hace falta |

---

## 14. Recetas de modificación

### Cambiar la sensación del scroll

En `SmoothScrollProvider`:

- `duration: 1.2` → valores más bajos = más directo; más altos = más pesado.
- `easing` → cambia la curva; mantén una función que termine en 1.
- `smoothWheel: false` → desactiva el suavizado de rueda.

### Desactivar Lenis por completo

Elimina el `SmoothScrollProvider` o haz que retorne los children sin crear Lenis. Los anchors usarán el fallback nativo de `useSmoothScrollTo`.

### Cambiar los colores del tema

Edita los `bg`/`fg` de `SectionThemeTrigger` en `src/app/page.tsx`. Asegúrate de que el `body` y las secciones sigan teniendo contraste.

### Cambiar el umbral del Navbar

Modifica `currentScrollY > 80`. Un valor mayor evita que se oculte al inicio; uno menor lo hace más sensible.

### Cambiar la altura del Footer

Actualiza `h-[440px]` en el footer exterior **y** en el hijo `fixed`. Si solo cambias uno, el recorte y el contenido se desalinean.

### Cambiar el spring de la barra de progreso

Ajusta `stiffness` (180) y `damping` (28). Más stiffness = respuesta más rápida; más damping = menos rebote.

### Cambiar la intensidad del grano

Modifica `opacity-[0.035]`, `baseFrequency` o `numOctaves`. Menos opacidad = más sutil; más frecuencia = grano más fino.

### Cambiar el cursor

- Tamaño base: `h-3.5 w-3.5`.
- Tamaño expandido: `h-20 w-20`.
- Color expandido: `bg-caramel`.
- Etiquetas: añade `data-cursor="..."` en cualquier elemento.

### Cambiar los tiempos del preloader

Ajusta las duraciones del timeline y, si cambian, recalcula los `delay` de `TextReveal` en el Hero (`2.1` y `2.45`).

---

## 15. Checklist de QA

- [ ] El preloader muestra el contador sin temblores y abre la cortina.
- [ ] Con reduced motion, el preloader no aparece o se salta.
- [ ] El scroll suave funciona y los anchors llevan a la sección con offset.
- [ ] Al cargar fuentes, los ScrollTrigger siguen alineados.
- [ ] El tema cambia al entrar en Carta y vuelve al subir.
- [ ] La navbar se oculta al bajar y reaparece al subir.
- [ ] Los enlaces de la navbar no provocan saltos bruscos.
- [ ] El footer se revela como cortina al final de la página.
- [ ] La barra de progreso llega al 100 % y no se queda a medias.
- [ ] El grano es sutil y no tapa el texto.
- [ ] El cursor cambia de tamaño y etiqueta sobre tarjetas e imagen.
- [ ] El cursor no aparece en táctil.
- [ ] La transición de página se ejecuta al navegar a `/tostadero` y volver.
- [ ] No hay warnings de hidratación.
- [ ] No hay listeners duplicados tras navegar varias veces.
- [ ] La consola no muestra errores de Lenis o ScrollTrigger.
- [ ] El scroll horizontal del body está bloqueado.
- [ ] Los overlays no bloquean clics fuera de su área.

---

## 16. Limitaciones conocidas

- **Navbar sin reduced motion:** el hide/show sigue animando.
- **Fallback de anchor sin offset:** `scrollIntoView` no compensa la navbar.
- **`rafId` residual:** código muerto en `SmoothScrollProvider`.
- **Footer de altura fija:** no se adapta a contenido variable.
- **Cursor nativo visible:** el componente es un overlay, no un reemplazo.
- **Múltiples capas en `z-50`:** funciona hoy, pero es frágil ante nuevas capas.
- **Modal y drawer sin focus trap ni bloqueo de scroll.**
- **Contraste por sección:** depende de colores explícitos; no hay verificación automatizada.
- **`clip-path` en footer:** requiere navegadores modernos; no hay fallback para navegadores muy antiguos.
- **Preloader y delays del Hero acoplados:** cambiar uno sin el otro descoordina la entrada.
