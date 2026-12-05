# Cafetto — Documentación de técnicas implementadas

Landing page de cafetería de especialidad construida con **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, **GSAP + ScrollTrigger**, **Motion (Framer Motion)**, **Lenis** y **Three.js / React Three Fiber**.

Este documento describe **qué técnicas se usan, dónde están implementadas y por qué**. No es un manual de usuario: es una referencia técnica para mantener y ampliar el proyecto.

---

## Índice

1. [Stack y arquitectura general](#1-stack-y-arquitectura-general)
2. [Sistema de diseño](#2-sistema-de-diseño)
3. [Estrategia de animación: GSAP vs Motion](#3-estrategia-de-animación-gsap-vs-motion)
4. [Scroll: Lenis, ScrollTrigger y efectos ligados al scroll](#4-scroll-lenis-scrolltrigger-y-efectos-ligados-al-scroll)
5. [Reveals: tipografía e imagen](#5-reveals-tipografía-e-imagen)
6. [Microinteracciones](#6-microinteracciones)
7. [WebGL y Three.js](#7-webgl-y-threejs)
8. [Componentes de UI con estado](#8-componentes-de-ui-con-estado)
9. [Rendimiento](#9-rendimiento)
10. [Accesibilidad](#10-accesibilidad)
11. [Particularidades de Next.js 16](#11-particularidades-de-nextjs-16)
12. [Mapa de archivos](#12-mapa-de-archivos)
13. [Deuda técnica y próximos pasos](#13-deuda-técnica-y-próximos-pasos)

---

## 1. Stack y arquitectura general

### Dependencias principales

| Librería | Uso |
| --- | --- |
| `next@16.4.6` | Framework, App Router, SSR, `next/font`, `next/dynamic` |
| `react@19.3.0` | UI y composición de componentes |
| `tailwindcss@4.3.3` + `@tailwindcss/turbopack` | Estilos utility-first con configuración CSS-first |
| `gsap@3.15` + `ScrollTrigger` | Animaciones imperativas, timelines, scroll y pinning |
| `motion@14` | Animaciones declarativas por estado, layout y shared elements |
| `lenis@1.3` | Smooth scroll con interpolación basada en `requestAnimationFrame` |
| `three@0.187` + `@react-three/fiber` + `@react-three/drei` | Escenas y shaders WebGL |

### Composición de providers en el layout raíz

`src/app/layout.tsx` monta una jerarquía de providers y capas globales:

```tsx
<MotionProvider>          {/* Config global de Motion + reduced motion */}
  <CartProvider>          {/* Estado global del carrito */}
    <ToastProvider>       {/* Notificaciones apilables */}
      <NoiseOverlay />    {/* Grano SVG global */}
      <ScrollProgressBar />
      <CustomCursor />
      <Preloader />
      <Navbar />
      <CartDrawer />
      <SmoothScrollProvider>   {/* Lenis + ScrollTrigger */}
        <div className="relative z-10 ... bg-background">
          {children}
        </div>
        <Footer />
      </SmoothScrollProvider>
    </ToastProvider>
  </CartProvider>
</MotionProvider>
```

**Patrón:** providers arriba, capas decorativas y navegación fuera del contenedor de scroll, y contenido envuelto por el proveedor de scroll suave.

### Transiciones de página con `template.tsx`

`src/app/template.tsx` aplica una entrada `opacity + y` en cada navegación. A diferencia de `layout.tsx`, `template.tsx` **se remonta en cada cambio de ruta**, lo que permite reiniciar la animación de entrada de forma limpia.

```tsx
<motion.div
  initial={{ opacity: 0, y: 14 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
/>
```

### Carga diferida de WebGL

Las escenas 3D se cargan solo en cliente con `next/dynamic` y `ssr: false`, evitando errores de SSR y reduciendo el JS inicial:

```tsx
const HeroCanvas = dynamic(
  () => import("@/components/three/HeroCanvas").then((m) => m.HeroCanvas),
  { ssr: false }
);
```

`LiquidImage` además aporta un `loading` fallback con una `<img>` estática, por lo que el contenido es visible antes de que WebGL esté listo.

---

## 2. Sistema de diseño

### Tailwind v4 CSS-first (`@theme inline`)

No existe `tailwind.config.js`. Todo el design system vive en `src/app/globals.css`:

- **Colores semánticos:** `background`, `foreground`, `espresso`, `roast`, `caramel`, `latte`, `crema`, `sage`.
- **Tipografías:** `--font-sans` (Geist), `--font-mono` (Geist Mono), `--font-serif` (Instrument Serif).
- **Curvas de easing personalizadas:** `--ease-expo-out`, `--ease-smooth`, usables como `ease-expo-out`.
- **Variables mutables en `:root`:** `--background` y `--foreground`, animadas por GSAP para los cambios de tema entre secciones.

```css
:root {
  --background: #f6f1ea;
  --foreground: #1c1512;
}

@theme inline {
  --color-espresso: #1c1512;
  --color-caramel: #b87333;
  --ease-expo-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-smooth: cubic-bezier(0.22, 1, 0.36, 1);
}
```

### Tipografía editorial

- **Instrument Serif itálica** para titulares y acentos editoriales.
- **Geist Mono** en mayúsculas con `tracking-widest` para metadatos, números de sección y etiquetas.
- **Geist Sans** para texto corrido.
- Cifras monetarias con `tabular-nums` para evitar cambios de ancho.
- Jerarquía por escala (`text-6xl` → `text-9xl`), cursivas y `leading` ajustado (`leading-[0.95]`).

### Lenguaje visual

- Numeración de secciones tipo editorial: `01 / Intro`, `02 / Historia`, `03 / Orígenes`…
- Líneas hairline con `border-espresso/10` y `h-px flex-1`.
- Layout asimétrico y mucho aire (`py-32 md:py-48`).
- Contraste de tema por sección: crema → espresso → crema.
- Selección de texto personalizada: `selection:bg-caramel/20`.
- Números decorativos gigantes (`text-[22vw]`) con opacidad muy baja.

### Textura de grano global

`NoiseOverlay` genera ruido procedural **sin peticiones de red ni JS**, usando un Data URI SVG con `feTurbulence`:

- `type="fractalNoise"` + `numOctaves="3"` para grano orgánico.
- `stitchTiles="stitch"` para que el patrón tileado no muestre costuras.
- `mix-blend-overlay` para integrar el ruido con los colores en lugar de pintar gris encima.
- `pointer-events-none` + `aria-hidden` para que no interfiera.

El Hero repite la técnica con su propia capa de grano y `backgroundSize: 200px`.

---

## 3. Estrategia de animación: GSAP vs Motion

El proyecto separa responsabilidades de forma deliberada:

| Necesidad | Herramienta | Motivo |
| --- | --- | --- |
| Scroll-driven, pinning, scrub, timelines, contadores | **GSAP** | Control preciso del progreso del scroll y del ciclo de vida con `gsap.context` |
| Estados de UI, montaje/desmontaje, layout, gestures | **Motion** | API declarativa, `AnimatePresence`, `layoutId`, drag y spring |
| Seguimiento de puntero de alto rendimiento | **GSAP `quickTo`** | Actualiza transforms sin crear tweens nuevos ni re-renders |
| Valores reactivos sin re-render | **MotionValue / `useSpring` / `useTransform`** | Física de resorte fuera del ciclo de render de React |

### `MotionProvider` y reduced motion global

```tsx
<MotionConfig reducedMotion="user">{children}</MotionConfig>
```

Con `reducedMotion="user"`, Motion respeta `prefers-reduced-motion` del sistema en **todas** las animaciones declarativas. GSAP se comprueba manualmente en cada componente con `window.matchMedia("(prefers-reduced-motion: reduce)")`.

### `gsap.context` y limpieza

Todos los componentes GSAP agrupan sus animaciones y ScrollTriggers dentro de `gsap.context(...)` con un `scope` y llaman a `ctx.revert()` en el cleanup. Esto:

- Evita memory leaks.
- Evita animaciones “fantasma” tras navegaciones SPA.
- Funciona correctamente con React Strict Mode (doble montaje en desarrollo).

### `useIsomorphicLayoutEffect`

`src/hooks/useIsomorphicLayoutEffect.ts` usa `useLayoutEffect` en cliente y `useEffect` en servidor. Se emplea en todos los componentes que miden el DOM o inicializan GSAP, evitando warnings de SSR y parpadeos antes del primer paint.

---

## 4. Scroll: Lenis, ScrollTrigger y efectos ligados al scroll

### 4.1 Smooth scroll con Lenis + integración real con GSAP

`SmoothScrollProvider` no se limita a instanciar Lenis: sincroniza su ciclo de animación con el ticker de GSAP para que ScrollTrigger lea la posición **interpolada** y no el `scrollY` nativo.

```tsx
const lenisInstance = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // easeOutExpo
  smoothWheel: true,
});

lenisInstance.on("scroll", ScrollTrigger.update);

gsap.ticker.add((time) => lenisInstance.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
```

Puntos clave:

- **Un único loop de animación** (`gsap.ticker`) en lugar de un `requestAnimationFrame` propio.
- **`lagSmoothing(0)`** para no introducir frames artificiales que desincronicen el parallax.
- **`ScrollTrigger.refresh()`** tras inicializar y también cuando:
  - terminan de cargar las fuentes web (`document.fonts.ready`),
  - cambia la altura del `body` (`ResizeObserver` sobre `document.body`).
  - Se aplica un debounce de 150 ms para agrupar refreshes.
- **Cleanup completo:** quita el callback del ticker, destruye Lenis y limpia el contexto.

### 4.2 Exposición de Lenis por contexto

La instancia se publica en un `React.Context` y se consume con:

- `useLenis()` — acceso directo.
- `useSmoothScrollTo()` — helper con fallback a `scrollIntoView({ behavior: "smooth" })`.

La Navbar lo usa para interceptar los anchors y compensar la altura fija con `offset: -80`.

### 4.3 Parallax multicapa en el Hero

`HeroSection` crea tres animaciones con `scrub`, cada una con distinta velocidad y rango:

```tsx
// Capa de grano: parallax lento
gsap.to(grainRef.current, {
  yPercent: -20,
  ease: "none",
  scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom top", scrub: 1.5 },
});

// Número editorial: parallax medio + fade
gsap.to(numberRef.current, {
  yPercent: -40, opacity: 0, ease: "none",
  scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "60% top", scrub: 1 },
});

// Contenido: fade-out al salir
gsap.to(contentRef.current, {
  opacity: 0, yPercent: -15, ease: "none",
  scrollTrigger: { trigger: sectionRef.current, start: "40% top", end: "80% top", scrub: 0.8 },
});
```

**Técnica:** `ease: "none"` es obligatorio con `scrub` para que el movimiento sea 1:1 con el scroll; `scrub` numérico añade suavizado en segundos.

### 4.4 Iluminación palabra por palabra (`HistoriaSection`)

Cada palabra es su **propio ScrollTrigger**, no un único tween con stagger. Así el efecto sigue la posición real de cada palabra en el documento:

```tsx
words.forEach((word) => {
  gsap.fromTo(word,
    { opacity: 0.12, color: "var(--color-roast)" },
    {
      opacity: 1, color: "var(--color-espresso)", ease: "none",
      scrollTrigger: { trigger: word, start: "top 88%", end: "top 50%", scrub: 0.5 },
    }
  );
});
```

Con `prefers-reduced-motion`, en lugar de animar se fija el estado final con `gsap.set(words, { opacity: 1, ... })`.

### 4.5 Scroll horizontal con pinning (`OrigenesSection`)

Técnica de “scroll horizontal dentro de scroll vertical”:

```tsx
const mm = gsap.matchMedia();
mm.add("(min-width: 768px)", () => {
  const getX = () => -(track.scrollWidth - window.innerWidth);

  const skewTo = gsap.quickTo(cards, "skewX", { duration: 0.4, ease: "power3.out" });
  const clampSkew = gsap.utils.clamp(-8, 8);

  gsap.to(track, {
    x: getX,
    ease: "none",
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: () => `+=${(track.scrollWidth - window.innerWidth) * 1.5}`,
      pin: true,
      scrub: 1,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => skewTo(clampSkew(self.getVelocity() / -300)),
    },
  });
});
```

Detalles importantes:

- **`x` y `end` son funciones** para recalcularse en resize (`invalidateOnRefresh`).
- **`end` multiplicado por 1.5** alarga el recorrido para que se sienta pausado y editorial.
- **`anticipatePin: 1`** evita el salto al activar el pin.
- **`gsap.matchMedia()`** (API moderna, no la deprecada `ScrollTrigger.matchMedia`) limita el efecto a desktop y ofrece cleanup al salir del breakpoint.
- **Skew por velocidad** con `quickTo` y `gsap.utils.clamp(-8, 8)`.
- En móvil no hay pin: el contenedor usa `overflow-x-auto snap-x snap-mandatory` con tarjetas `snap-center`.
- **No se aplica `overflow-hidden` a la sección pinada**, porque rompería el pin.

### 4.6 Marquee infinito con inercia de scroll (`InfiniteMarquee`)

Bucle infinito sin saltos mediante duplicación del contenido:

1. Se renderizan dos grupos idénticos (A y B).
2. Se anima el track de `xPercent: 0` a `xPercent: -50`.
3. Al llegar a `-50`, el grupo B ocupa exactamente la posición visual del A inicial.
4. Con `repeat: -1` y `ease: "none"` el reinicio es imperceptible.

La velocidad reacciona al scroll manipulando el `timeScale` del tween base, no animando CSS:

```tsx
const direction = self.direction === -1 ? -1 : 1;
const boost = gsap.utils.clamp(1, 4)(1 + Math.abs(self.getVelocity()) / 800);

gsap.to(tween, {
  timeScale: direction * boost,
  duration: 0.3,
  ease: "power2.out",
  overwrite: "auto",
  onComplete: () => {
    gsap.to(tween, { timeScale: direction, duration: 0.6, ease: "power2.out" });
  },
});
```

**Técnica:** aceleración rápida al scrollear y desaceleración más lenta al soltar, generando sensación de inercia. `clamp(1, 4)` evita velocidades caóticas.

### 4.7 Cambio de tema por sección (`SectionThemeTrigger`)

En lugar de cambiar clases de Tailwind, anima **custom properties CSS en `document.documentElement`**:

```tsx
gsap.to(document.documentElement, {
  "--background": bg,
  "--foreground": fg,
  duration: 0.75,
  ease: "power2.out",
  overwrite: "auto",
});
```

Se dispara con `onEnter` **y** `onEnterBack`, por lo que el tema se restaura al subir. Como el `body` usa `background-color: var(--background)` y `color: var(--foreground)`, el cambio se propaga globalmente con transición suave.

### 4.8 Barra de progreso de scroll

`ScrollProgressBar` combina `useScroll` + `useSpring` de Motion y anima **`scaleX`** (propiedad compuesta por GPU), no `width` (que provocaría layout thrashing). `origin-left` es imprescindible para que crezca de izquierda a derecha.

### 4.9 Navbar auto-ocultable

`Navbar` detecta dirección de scroll y anima `yPercent` con GSAP:

- **Cero re-renders:** la lógica vive en un `useEffect` con variables locales, no en `useState`.
- **Listener pasivo:** `{ passive: true }`.
- **Umbral:** solo se oculta tras 80 px de scroll y si la dirección es descendente.
- **`overwrite: "auto"`:** cancela la animación anterior si el usuario invierte la dirección.
- Los anchors internos delegan en Lenis.

### 4.10 Footer con reveal tipo cortina

`Footer` no usa `position: sticky` (problemático con `overflow-x: hidden`). En su lugar:

1. Un contenedor exterior `relative` con altura fija (`h-[440px]`) reserva espacio en el flujo.
2. Un hijo `fixed bottom-0 h-[440px]` permanece anclado al viewport.
3. El `clip-path: polygon(...)` del contenedor exterior crea una “ventana” que revela el footer conforme se scrollea.

---

## 5. Reveals: tipografía e imagen

### 5.1 `TextReveal` — máscara palabra por palabra

Estructura de doble span: el exterior actúa de máscara (`overflow-hidden`) y el interior es el que se desplaza.

```tsx
<span className="inline-block overflow-hidden align-bottom">
  <span data-word className="inline-block will-change-transform">
    {word}
    {index < words.length - 1 ? "\u00A0" : ""}
  </span>
</span>
```

Animación:

```tsx
gsap.fromTo(words,
  { yPercent: 110, opacity: 0 },
  { yPercent: 0, opacity: 1, duration: 0.85, stagger, delay, ease: "power4.out" }
);
```

Detalles técnicos:

- **`yPercent`** en lugar de `top`/`y` para animar con transform (GPU) sin repaints.
- **`\u00A0` (NBSP)** entre palabras: un espacio normal puede colapsarse entre `inline-block`, causando saltos de línea o pérdida de espaciado.
- **`aria-label` con el texto completo** en el contenedor: sin él, un lector de pantalla leería palabras fragmentadas con pausas artificiales.
- **`data-word`** como selector estable para GSAP.
- Acepta la etiqueta semántica vía prop `as` (`h1`, `h2`, `p`…).

En el Hero, los delays (`2.1` y `2.45`) están coordinados con la duración del Preloader.

### 5.2 `ImageReveal` — cortina `clip-path` + zoom-out

Dos capas y un timeline con ScrollTrigger:

```tsx
const CLIP_FROM = {
  up:    "inset(100% 0% 0% 0%)",
  down:  "inset(0% 0% 100% 0%)",
  left:  "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
};
```

```tsx
const tl = gsap.timeline({
  scrollTrigger: { trigger: containerRef.current, start: "top 82%", once: true },
});

tl.fromTo(containerRef.current,
    { clipPath: CLIP_FROM[direction] },
    { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "power4.out" }
  )
  .fromTo(mediaRef.current,
    { scale: 1.18 },
    { scale: 1, duration: 1.3, ease: "power3.out" },
    "<" // inicia al mismo tiempo que la cortina
  );
```

**Coreografía:** la máscara (1.1 s) y el zoom-out (1.3 s) empiezan juntos, pero el zoom termina después, creando una sensación de “asentamiento” cinematográfico. `overflow-hidden` actúa como fallback de seguridad y `once: true` evita repetir la animación al volver a pasar.

### 5.3 `Preloader` — contador + cortina

Timeline GSAP en cuatro pasos:

1. Entrada de la marca (`y` + `opacity`).
2. Contador de 0 a 100.
3. Salida del texto hacia arriba.
4. Apertura de cortina con `clipPath: inset(0% 0% 100% 0%)`.

Técnicas destacadas:

- **El contador no usa `useState`.** Anima un objeto JS plano (`{ value: 0 }`) y muta el DOM directamente desde `onUpdate` con `textContent`. Evita ~100 re-renders.
- **`tabular-nums`** en el contador: todos los dígitos ocupan el mismo ancho y el número no “tiembla”.
- **`gsap.context()`** para cleanup seguro en Strict Mode.
- **`prefers-reduced-motion`:** salta la animación y desmonta el preloader inmediatamente.
- **`aria-hidden="true"`:** es puramente transicional, no aporta información.
- **`useIsomorphicLayoutEffect`:** seguro en SSR.

---

## 6. Microinteracciones

### 6.1 `MagneticButton` — atracción magnética + parallax interno

- `gsap.quickTo` para `x`/`y` del botón y del texto. `quickTo` reutiliza una función optimizada en lugar de crear un tween por `mousemove`.
- Easing `elastic.out(1, 0.4)` para un retorno con rebote sutil.
- El texto se mueve al **45 %** del desplazamiento del botón, generando parallax y profundidad.
- Se desactiva en táctil (`pointer: coarse`) y con `prefers-reduced-motion`.
- Componente **polimórfico**: renderiza `<a>` si recibe `href`, `<button>` si recibe `onClick`.
- **Relleno líquido** en CSS puro: una capa absoluta con `translate-y-full` que sube a `translate-y-0` con `group-hover`, usando `ease-expo-out`.

### 6.2 `TiltCard` — tilt 3D sin re-renders

Pipeline de datos:

```
mousemove → normalización [-0.5, 0.5] → useMotionValue
          → useSpring (física) → useTransform (grados) → motion.div (transform)
```

- **`useMotionValue`** almacena la posición fuera del estado de React: no hay re-render por movimiento.
- **`useSpring`** (`stiffness: 260`, `damping: 24`) aporta inercia orgánica.
- **`useTransform`** mapea la posición normalizada a `rotateX`/`rotateY`. Los ejes están invertidos intencionalmente: `rotateX` usa el movimiento vertical y `rotateY` el horizontal.
- **`perspective: 1000`** en el contenedor exterior es obligatorio para que el 3D se perciba.
- **`transformStyle: "preserve-3d"`** permite que los hijos vivan en el espacio 3D.
- Se desactiva en táctil y reduced motion.

### 6.3 `CustomCursor` — cursor contextual de alto rendimiento

- Posición con `gsap.quickTo` (`duration: 0.22`), que produce un ligero lag orgánico y **cero re-renders** por píxel.
- **Delegación de eventos** en `document` (`mouseover` / `mouseout`) en lugar de listeners por elemento.
- **`.closest("[data-cursor]")`** sube por el DOM y lee la etiqueta. Cualquier componente puede declarar `data-cursor="Ver"` sin acoplarse al cursor.
- Estados discretos (`label`, `isVisible`) sí usan `useState`, porque cambian poco.
- Morphing visual con transición CSS de `width`, `height`, `background-color` y `opacity`; `mix-blend-difference` en estado base.
- `pointer-events-none` para no bloquear clics; `aria-hidden` por ser decorativo.
- Desactivado en táctil y reduced motion.

Usos actuales: `data-cursor="Explorar"` en tarjetas de orígenes, `data-cursor="Ver"` en productos y `data-cursor="Ondular"` en la imagen líquida.

### 6.4 Indicadores con `layoutId` (FLIP)

**Tabs de la carta** (`CartaSection`) y **selectores** (`SpringSelector`) usan un único elemento con `layoutId`. Motion calcula la diferencia de posición/tamaño entre renders (técnica FLIP) y la anima con spring:

```tsx
{isActive && (
  <motion.span
    layoutId="carta-active-tab"
    transition={{ type: "spring", stiffness: 380, damping: 32 }}
    className="absolute inset-0 rounded-full bg-crema"
  />
)}
```

En los selectores del modal se usan `layoutId` distintos (`modal-tamano-pill`, `modal-tueste-pill`) para que los indicadores no colisionen entre sí.

### 6.5 Shared element transition tarjeta → modal

La tarjeta y el modal comparten `layoutId={`card-${item.id}`}`. Al hacer clic, Motion interpola posición, tamaño, radio de borde y color entre ambos, creando la ilusión de que la tarjeta “se expande” en el modal.

### 6.6 Transiciones de listas con `AnimatePresence`

- **Grid de productos:** `<AnimatePresence mode="wait">` con `key={activeCategory}`. La salida termina antes de que entre la nueva categoría, evitando solapamientos.
- **Toasts:** `mode="popLayout"` + `layout` para reacomodar la pila al añadir/eliminar.
- **Acordeón FAQ:** `initial={false}` para que el primer render no anime.

### 6.7 Acordeón FAQ con `height: "auto"`

Motion mide el alto real del DOM y lo interpola, evitando el hack de `max-height`:

```tsx
<motion.div
  initial={{ height: 0, opacity: 0 }}
  animate={{ height: "auto", opacity: 1 }}
  exit={{ height: 0, opacity: 0 }}
  transition={{ duration: 0.35, ease: EASE_SMOOTH }}
  className="overflow-hidden"
/>
```

El icono `+` rota 45° con `motion.span`, y el botón expone `aria-expanded`.

### 6.8 Toast descartable con drag

Cada toast tiene `drag="x"`, `dragConstraints` y `dragElastic`. Al soltar, se descarta si:

```tsx
info.offset.x < -70 || info.velocity.x < -300
```

La pila se limita a 4 elementos con `prev.slice(-3)` + el nuevo, y el contenedor tiene `aria-live="polite"`.

### 6.9 Cart drawer con gesto de cierre

- Entrada/salida con variantes (`x: "100%"` ↔ `x: "0%"`) y spring.
- `drag="x"` solo hacia la derecha (`dragConstraints={{ left: 0 }}`), con `dragElastic` asimétrico.
- Cierre por distancia (`> 120px`) **o** velocidad (`> 400px/s`).
- Filas con `staggerChildren` y `delayChildren`.
- Backdrop con fade y `backdrop-blur`.
- `role="dialog"`, `aria-modal`, `aria-label`.

---

## 7. WebGL y Three.js

Todas las escenas 3D son **decorativas** (`aria-hidden`), se cargan en cliente y respetan reduced motion (no se renderizan o se sustituyen por una imagen estática).

### 7.1 `HeroCanvas` — escena principal

- `dpr={[1, 2]}` limita la resolución en pantallas Retina para mantener fps.
- `gl={{ alpha: true, antialias: true }}` para fondo transparente sobre el crema.
- `pointer-events-none` para no bloquear texto ni CTA.
- `Suspense fallback={null}` para carga asíncrona.
- **Rig de cámara por scroll:** `useFrame` calcula el progreso y hace `lerp` de posición y rotación:

```tsx
const progress = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
camera.position.z = THREE.MathUtils.lerp(camera.position.z, 5.5 - progress * 1.4, factor);
camera.position.y = THREE.MathUtils.lerp(camera.position.y, progress * 0.65, factor);
camera.rotation.x = THREE.MathUtils.lerp(camera.rotation.x, -progress * 0.12, factor);
```

- Iluminación multicapa: ambiente crema, direccional cálida, punto cobre y relleno latte.
- `Float` de drei para flotación idle y `Sparkles` para destellos.

### 7.2 `CoffeeBean` — geometría procedural

No usa un modelo externo: parte de `SphereGeometry(1, 48, 48)` y deforma vértices **una sola vez** en `useMemo`:

- Escalado no uniforme (`x * 0.88`, `y * 1.32`, `z * 0.68`) para la silueta de haba.
- Hendidura frontal con curva S: `sCurve = 0.065 * Math.sin(y * 2.1)`.
- Profundidad gaussiana: `Math.exp(-((distFromCrease / 0.13) ** 2))`.
- Modulación vertical con `Math.cos((y / 1.32) * (Math.PI / 2))` para que el surco se desvanezca en los polos.
- `computeVertexNormals()` tras deformar: imprescindible para que la luz dibuje el surco.
- Seguimiento del ratón con `useRef` + listener global `{ passive: true }` y `lerp` en `useFrame`.
- `geometry.dispose()` en cleanup.

### 7.3 `SteamShader` — vapor procedural GLSL

Sin texturas externas: todo se calcula en GPU.

**Vertex shader:** ondulación lateral proporcional a `uv.y`, de modo que la base no se mueve y la parte superior se dispersa:

```glsl
float sway = sin(pos.y * 2.2 - uTime * 1.4) * 0.16 * uv.y;
pos.x += sway;
```

**Fragment shader:**

- `hash` pseudoaleatorio + **Value Noise** con interpolación quíntica.
- **FBM** de 4 octavas para detalle fractal.
- UV desplazadas verticalmente con el tiempo para simular ascenso.
- Máscaras `smoothstep` en los cuatro bordes para evitar el rectángulo recortado.
- `smoothstep(0.32, 0.85, n)` para densidades y transparencias.
- `alpha = ... * 0.42`.

Configuración crítica: `transparent`, `depthWrite: false`, `side: DoubleSide` y `planeGeometry` con segmentos `(16, 32)` para que la deformación tenga vértices intermedios.

### 7.4 `WarmHalo` — bloom falso sin post-procesado

Un único plano con shader radial sustituye a `EffectComposer + UnrealBloomPass`:

- Distancia al centro (`vec2(0.5)`).
- Pulso del radio con `sin(uTime * 1.2) * 0.04`.
- `smoothstep` para el degradado radial.
- `pow(glow, 2.2)` para acentuar el centro.
- `mix(uColorOuter, uColorInner, glow)`.
- Opacidad final `glow * 0.38`.

Resultado: efecto glow con **un solo draw call**, aproximadamente 10× más barato que un pase completo de post-procesado.

### 7.5 `AromaParticles` — partículas eficientes

- `BufferGeometry` + `Float32Array` para posiciones, velocidades y fases.
- **Random determinista** (`seededRandom` con `Math.sin`) para que las posiciones no cambien entre renders.
- Actualización **in-place** en `useFrame` (cero asignaciones por frame).
- Movimiento vertical independiente del framerate (`delta * speed`) y oscilación horizontal sinusoidal por fase.
- **Wrap-around:** si `y > 2.6`, se recoloca en `y = -2.6`, creando un sistema infinito con solo 120 partículas.
- `posAttr.needsUpdate = true` para subir los datos a la GPU.
- `sizeAttenuation`, `transparent` y `depthWrite={false}` para partículas correctas.

### 7.6 `LiquidImage` — distorsión líquida + aberración cromática

- Distorsión calculada **por píxel en el fragment shader** (el vertex es pass-through).
- Onda radial con decaimiento exponencial:

```glsl
float ripple = sin(dist * 18.0 - uTime * 4.5) * exp(-dist * 4.5);
vec2 offset = normalize(uv - uMouse + 0.0001) * ripple * 0.035 * uHover;
```

- **Aberración cromática:** muestrea R, G y B con offsets distintos (`1.15`, `1.0`, `0.85`).
- Uniforms (`uHover`, `uMouse`) interpolados con `lerp` en `useFrame` para transiciones suaves.
- El estado de hover y la posición del ratón se guardan en `useRef`: cero re-renders por `mousemove`.
- Conversión de coordenadas DOM a UV invirtiendo Y: `1 - (clientY - top) / height`.
- El mesh se escala al `viewport` de R3F, por lo que es responsive sin CSS complejo.
- `planeGeometry` con 1 segmento: no hace falta más porque la geometría no se deforma.
- Fallback `<img>` si reduced motion, y `loading` fallback durante la carga dinámica.

### 7.7 Gestión común de recursos GPU

Todos los componentes 3D:

- Crean materiales/geometrías en `useMemo` para no recrearlos en cada render.
- Llaman a `.dispose()` en el cleanup de `useEffect`.
- Actualizan uniforms/atributos desde `useFrame`.

---

## 8. Componentes de UI con estado

### 8.1 Carrito (`cart-context.tsx`)

- `React.Context` + `useState`, montado en el layout raíz.
- Contexto inicializado en `null` y hook que **lanza error explícito** si se usa fuera del provider.
- `addItem` usa la forma funcional `setItems(prev => ...)` para evitar race conditions con clics rápidos.
- Si el item ya existe, incrementa `quantity`; si no, lo añade con `quantity: 1`.
- Al añadir, abre automáticamente el drawer como feedback.
- **Limitación conocida:** estado solo en memoria (sin `localStorage`) y sin `updateQuantity`.

### 8.2 Notificaciones (`ToastProvider`)

- Cola con máximo 4 toasts.
- Auto-descarte a los 3.5 s.
- IDs únicos con `Date.now()` + sufijo aleatorio.
- `dismiss` y `notify` memoizados con `useCallback`.
- Drag horizontal para descartar manualmente.

### 8.3 Modal de producto (`CartaSection`)

- Estado local `selectedItem`.
- Cierre con `Escape` mediante listener global que se limpia al desmontar.
- Cierre con clic en backdrop y `stopPropagation` en el contenido.
- Shared element transition con `layoutId`.
- Añadir al carrito + toast + cierre en una sola acción.

### 8.4 Datos de la carta (`src/lib/menu-data.ts`)

- Contenido tipado (`MenuItem`, `MenuCategory`) separado de la UI.
- Categorías filtradas en cliente a partir de la categoría activa.

---

## 9. Rendimiento

Resumen de las técnicas de rendimiento aplicadas:

### Evitar re-renders de React

| Técnica | Dónde |
| --- | --- |
| `useRef` para puntero/estado de alta frecuencia | `CoffeeBean`, `LiquidImage`, `CartDrawer` |
| `useMotionValue` / `useSpring` | `TiltCard`, `ScrollProgressBar` |
| `gsap.quickTo` | `MagneticButton`, `CustomCursor`, `OrigenesSection` |
| Mutación directa del DOM (`textContent`, `gsap.to`) | `Preloader`, `Navbar`, `SectionThemeTrigger` |
| Listeners + variables locales en vez de `useState` | `Navbar` |

### Propiedades compuestas (GPU)

- `transform` (`x`, `y`, `yPercent`, `scale`, `rotateX/Y`, `skewX`).
- `opacity`.
- `scaleX` en la barra de progreso (evita `width`).
- `clip-path` para reveals.
- `will-change-transform` puntual en elementos animados.

### Carga y memoria

- WebGL cargado con `dynamic(..., { ssr: false })` y fallback estático.
- `dpr` limitado a `[1, 2]`.
- Materiales y geometrías memorizados y liberados con `.dispose()`.
- Animaciones de partículas in-place sin asignaciones por frame.
- Ruido visual con SVG inline (0 peticiones).
- Shaders procedurales en lugar de secuencias de imágenes.

### Scroll e hidratación

- Listeners de scroll pasivos.
- Un único loop de animación (GSAP ticker).
- `ScrollTrigger.refresh()` con debounce tras carga de fuentes y cambios de altura.
- `useIsomorphicLayoutEffect` para medir tras el DOM pero antes del paint.
- `invalidateOnRefresh` para recalcular medidas en resize.
- `clamp` de velocidades para evitar animaciones descontroladas.
- Animaciones independientes del framerate usando `delta`.

### Formato y legibilidad

- `tabular-nums` en contadores y precios.
- Saltos de línea controlados con `<br />` en titulares para evitar viudas y huérfanas.

---

## 10. Accesibilidad

### Movimiento reducido

- `MotionConfig reducedMotion="user"` global.
- Comprobación manual de `prefers-reduced-motion` en: Preloader, SmoothScrollProvider, TextReveal, ImageReveal, HeroSection, HistoriaSection, SectionThemeTrigger, TiltCard, MagneticButton, CustomCursor, HeroCanvas y LiquidImage.
- Cuando se desactiva:
  - El preloader se salta.
  - Lenis no se inicializa (scroll nativo).
  - Las animaciones no se registran y el contenido queda en su estado final.
  - WebGL no se renderiza o se sustituye por una imagen.

### Dispositivos táctiles

Detección con `matchMedia("(pointer: coarse)")` para desactivar:

- Cursor personalizado.
- Efecto magnético.
- Tilt 3D.

### Semántica y ARIA

- Texto dividido en spans con `aria-label` completo (`TextReveal`, `HistoriaSection`).
- Tabs con `role="tablist"`, `role="tab"`, `aria-selected`.
- Acordeón con `aria-expanded`.
- Modal y drawer con `role="dialog"`, `aria-modal`, `aria-label`.
- Toasts con `aria-live="polite"`.
- Botones de cierre con `aria-label`.
- Elementos decorativos con `aria-hidden="true"`.
- Imagen WebGL expuesta como `role="img"` + `aria-label`.
- Enlaces internos con `preventDefault` + scroll suave, evitando saltos bruscos.

### Teclado

- Cierre de modal con `Escape`.
- Controles nativos (`button`, `a`) para foco y activación estándar.

---

## 11. Particularidades de Next.js 16

### `next.config.ts`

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

- **`cacheComponents`** y **`partialPrefetching`** activan los modelos de caché y prefetch de Next 16.
- **Turbopack** procesa CSS con el loader oficial de Tailwind v4.

### `next/font`

Las tres familias se cargan con `next/font/google`, generan variables CSS y se aplican al `<html>`. Esto evita FOUT, autocarga las fuentes y permite que Tailwind las consuma vía `@theme inline`.

### `dynamic` + `ssr: false`

Patrón obligatorio para WebGL: el módulo de Three.js no se evalúa en servidor y solo se descarga cuando el componente se monta en cliente.

### `LayoutProps<"/">`

El layout usa el tipo generado por Next 16 para las props de ruta, en lugar de declarar `{ children: ReactNode }` manualmente.

### Separación `layout` / `template`

- `layout` conserva providers y estructura entre navegaciones.
- `template` se remonta y permite animar la entrada de cada ruta.

---

## 12. Mapa de archivos

### App

| Archivo | Responsabilidad |
| --- | --- |
| `src/app/layout.tsx` | Providers, fuentes, metadata, capas globales |
| `src/app/page.tsx` | Composición de secciones y temas |
| `src/app/template.tsx` | Transición de página |
| `src/app/globals.css` | Design tokens, Tailwind v4, easing, base |
| `src/app/tostadero/page.tsx` | Página secundaria del tostadero |

### Animaciones (GSAP / Lenis)

| Archivo | Técnica |
| --- | --- |
| `MotionProvider.tsx` | `MotionConfig` + reduced motion |
| `SmoothScrollProvider.tsx` | Lenis + ticker GSAP + refresh |
| `Preloader.tsx` | Contador sin re-renders + cortina `clip-path` |
| `TextReveal.tsx` | Máscara palabra por palabra |
| `ImageReveal.tsx` | `clip-path` + zoom-out con timeline |
| `InfiniteMarquee.tsx` | Bucle infinito + inercia por velocidad |
| `SectionThemeTrigger.tsx` | Animación de custom properties globales |
| `TiltCard.tsx` | Tilt 3D con MotionValues |

### Secciones

| Archivo | Técnica |
| --- | --- |
| `HeroSection.tsx` | Parallax multicapa + canvas 3D |
| `HistoriaSection.tsx` | Iluminación por palabra con ScrollTrigger |
| `OrigenesSection.tsx` | Scroll horizontal con pin + skew por velocidad |
| `CartaSection.tsx` | Tabs FLIP, shared elements, modal, carrito |
| `FaqSection.tsx` | Acordeón `height: auto` |

### Three.js

| Archivo | Técnica |
| --- | --- |
| `HeroCanvas.tsx` | Canvas, luces, cámara por scroll, Sparkles |
| `CoffeeBean.tsx` | Geometría procedural + seguimiento de puntero |
| `SteamShader.tsx` | Vapor GLSL con Value Noise + FBM |
| `WarmHalo.tsx` | Glow radial sin post-procesado |
| `AromaParticles.tsx` | Partículas con BufferGeometry + wrap-around |
| `LiquidImage.tsx` | Distorsión UV + aberración cromática |

### UI

| Archivo | Técnica |
| --- | --- |
| `Navbar.tsx` | Hide/show por dirección + anchors con Lenis |
| `Footer.tsx` | Reveal con `clip-path` y `fixed` |
| `MagneticButton.tsx` | `quickTo` + parallax + relleno líquido |
| `CustomCursor.tsx` | Delegación de eventos + `data-cursor` |
| `NoiseOverlay.tsx` | Grano SVG procedural |
| `ScrollProgressBar.tsx` | `scaleX` con spring |
| `ToastProvider.tsx` | Pila con `AnimatePresence` + drag |
| `SpringSelector.tsx` | `layoutId` + variantes + `whileTap` |
| `CartDrawer.tsx` | Drawer con drag-to-close + stagger |

### Hooks y estado

| Archivo | Responsabilidad |
| --- | --- |
| `useIsomorphicLayoutEffect.ts` | `useLayoutEffect` seguro en SSR |
| `useSmoothScrollTo.ts` | Scroll suave con fallback nativo |
| `cart-context.tsx` | Estado global del carrito |
| `menu-data.ts` | Datos tipados de la carta |

---

## 13. Deuda técnica y próximos pasos

Estas técnicas **no están implementadas** y son candidatas naturales para una siguiente iteración:

- **Persistencia del carrito** en `localStorage` o backend.
- **Decrementar cantidad** desde el drawer (`updateQuantity`).
- **Focus trap y restauración de foco** en modal y drawer; hoy solo se cierra con `Escape`.
- **Bloqueo de scroll del body** cuando hay modal/drawer abierto.
- **Tests** unitarios/E2E (no hay suite configurada).
- **Preferencia de tema** más allá del cambio por sección (modo claro/oscuro manual).
- **Optimización de imágenes** con `next/image` en lugar de `<img>` (la imagen del tostadero y el fallback de WebGL).
- **Analítica y eventos** de conversión.
- **`ObjectURL`/`dispose` de texturas** en `LiquidImage` si se permitiera cambiar de `src` en caliente.
- **Reduced motion reactivo** a cambios en vivo (`matchMedia` listener), no solo en el montaje.
- **`OrigenesSection` no comprueba `prefers-reduced-motion`**: el scroll horizontal con pin sigue activo; conviene desactivarlo o sustituirlo por swipe nativo también en desktop con esa preferencia.

---

> Documento generado a partir de la implementación actual. Si se añade una técnica nueva, conviene registrarla en la sección correspondiente y actualizar el mapa de archivos.
