# Cafetto — Laboratorio de Animación Web (Next.js 16 + TS + Tailwind v4)

Landing page editorial para una cafetería de especialidad y tostadero artesanal, construida como laboratorio práctico de animaciones de vanguardia a 60fps.

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Estilos:** Tailwind CSS v4 (`@theme inline` en `src/app/globals.css`)
- **Smooth Scroll:** `lenis` sincronizado con `gsap.ticker`
- **Coreografía & Scroll:** `gsap` + `ScrollTrigger`
- **Física & UI:** `motion` (Framer Motion)
- **3D & Shaders:** `three` + `@react-three/fiber` + `@react-three/drei`

---

## Chuletario de Técnicas Implementadas

### 1. Cimientos y Smooth Scroll (`Lenis` + `GSAP`)
- **SmoothScrollProvider** (`src/components/animations/SmoothScrollProvider.tsx`): expone Lenis vía React Context (`useLenis` / `useSmoothScrollTo`), conecta `lenis.on("scroll", ScrollTrigger.update)` con `gsap.ticker`, y recalcula `ScrollTrigger.refresh()` al terminar `document.fonts.ready` y en `ResizeObserver`.
- **useIsomorphicLayoutEffect** (`src/hooks/useIsomorphicLayoutEffect.ts`): evita warnings de `useLayoutEffect` en SSR y ejecuta los `gsap.context()` antes del *paint*.
- **Preloader** (`src/components/animations/Preloader.tsx`): contador `0% → 100%` mutando el DOM por `ref` (cero re-renders) + cortina `clip-path`.
- **Navbar** (`src/components/ui/Navbar.tsx`): listener de scroll pasivo con `yPercent: -100 | 0` y `overwrite: "auto"`.
- **Botón y Cursor magnéticos** (`MagneticButton.tsx`, `CustomCursor.tsx`): seguimiento a 60fps con `gsap.quickTo` y delegación de eventos sobre `[data-cursor]`.

### 2. Narrativa de Scroll (`GSAP ScrollTrigger`)
- **Hero Parallax Multicapa** (`HeroSection.tsx`): capas independientes con `scrub` a distintas velocidades.
- **Texto iluminado por palabra** (`HistoriaSection.tsx`): un `ScrollTrigger` por palabra con `scrub: 0.5`.
- **Galería horizontal con pinning** (`OrigenesSection.tsx`): `gsap.matchMedia()` + `pin: true` + `anticipatePin: 1` en desktop; swipe nativo con `snap-x` en móvil; *skew* dinámico ligado a `self.getVelocity()`.
- **Marquee infinito reversible** (`InfiniteMarquee.tsx`): modula `timeScale` según dirección y velocidad del scroll.
- **Tematización dinámica** (`SectionThemeTrigger.tsx`): interpola `--background` y `--foreground` en `:root` al entrar/salir de cada sección.
- **ImageReveal** (`ImageReveal.tsx`): cortina `clip-path` + `scale(1.18 → 1)`.

### 3. Física de Resorte y Micro-interacciones (`motion`)
- **Tabs y selectores con `layoutId`** (`CartaSection.tsx`, `SpringSelector.tsx`): técnica FLIP con física *spring*.
- **Shared Element Modal** (`CartaSection.tsx`): expansión de tarjeta a modal compartiendo `layoutId`.
- **Carrito deslizable** (`CartDrawer.tsx`) y **Toasts apilables** (`ToastProvider.tsx`): `AnimatePresence` + `drag="x"` para descartar por distancia o velocidad.
- **Tarjetas 3D Tilt** (`TiltCard.tsx`): `useMotionValue` + `useSpring` + `useTransform` sin re-renders (desactivado en pantallas táctiles).
- **Barra de progreso** (`ScrollProgressBar.tsx`) y **Acordeón fluido** (`FaqSection.tsx` con `height: "auto"`).

### 4. Three.js, React Three Fiber y Shaders GLSL
- **Grano de café 3D** (`CoffeeBean.tsx`): deformación procedural de `SphereGeometry` con hendidura en S y `computeVertexNormals()`.
- **Partículas de aroma** (`AromaParticles.tsx`): `BufferGeometry` actualizada *in-place* en `useFrame`.
- **Shaders GLSL** (`SteamShader.tsx`, `WarmHalo.tsx`, `LiquidImage.tsx`): ruido fBm animado por `uTime`, halo radial y distorsión líquida con aberración cromática al hover.
- **Carga diferida y cámara** (`HeroCanvas.tsx`): `next/dynamic` (`ssr: false`), `<Suspense>`, `ScrollCameraRig` en `useFrame`, y desactivado en móvil (`< 768px`) y `prefers-reduced-motion`.

### 5. Pulido, Accesibilidad y Producción
- **Transiciones de ruta** (`src/app/template.tsx` + `/tostadero`).
- **Grano analógico SVG** (`NoiseOverlay.tsx`) y **Footer cortina** (`Footer.tsx` con `clip-path` + `fixed`).
- **Accesibilidad:** `<MotionConfig reducedMotion="user">` (`MotionProvider.tsx`) y comprobación de `prefers-reduced-motion` en animaciones GSAP y WebGL.

---

## Desarrollo local

```bash
npm install
npm run dev
```

Verificación de tipos, lint y producción:

```bash
npx tsc --noEmit
npm run lint
npm run build
```
