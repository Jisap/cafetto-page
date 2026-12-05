# Documentación técnica detallada — Cafetto

Esta carpeta contiene la documentación **profunda** de cada sección de la landing page y de los sistemas transversales que la sostienen. Cada documento explica no solo *qué* se hizo, sino *cómo funciona por dentro*, *por qué se eligió esa técnica* y *cómo modificarla sin romper nada*.

El archivo [`../TECNICAS.md`](../TECNICAS.md) es el **mapa general** (catálogo de técnicas). Los documentos de esta carpeta son el **detalle de implementación** por área.

---

## Índice

| # | Documento | Cubre |
| --- | --- | --- |
| 01 | [Hero](01-hero.md) | Parallax multicapa, `TextReveal` en el titular, `MagneticButton`, escena WebGL completa (cámara, grano procedural, vapor GLSL, halo, partículas), grano de fondo |
| 02 | [Historia](02-historia.md) | Iluminación palabra por palabra con un `ScrollTrigger` por palabra, animación de `opacity` y `color`, fallback de movimiento reducido |
| 03 | [Orígenes](03-origenes.md) | Scroll horizontal con `pin`, cálculo dinámico de `x`/`end`, `gsap.matchMedia`, skew por velocidad, swipe con `snap` en móvil |
| 04 | [Carta](04-carta.md) | Tabs con `layoutId` (FLIP), `AnimatePresence mode="wait"`, tarjetas con tilt 3D, modal con shared element transition, selectores spring, `ImageReveal` + `LiquidImage` (shader) |
| 05 | [Preguntas frecuentes](05-preguntas-frecuentes.md) | Acordeón con `height: "auto"`, `AnimatePresence`, rotación del icono, accesibilidad |
| 06 | [Experiencia global](06-experiencia-global.md) | Preloader, Lenis + ScrollTrigger, cambio de tema por sección, Navbar auto-ocultable, Footer cortina, barra de progreso, grano global, cursor contextual, transición de página, `MotionProvider` |
| 07 | [Carrito y notificaciones](07-carrito-y-notificaciones.md) | `CartProvider`, `CartDrawer` con drag-to-close, `ToastProvider` con pila y drag, integración con la carta |

---

## Convenciones de los documentos

Cada documento sigue una estructura común para facilitar la consulta:

1. **Ficha rápida** — archivos implicados, dependencias y responsabilidad.
2. **Diagrama de flujo** — cómo viajan los datos o cómo se encadenan las animaciones.
3. **Técnicas, una por una** — explicación, código real, parámetros y alternativas.
4. **Accesibilidad** — qué se cubre y qué queda pendiente.
5. **Rendimiento** — qué cuesta y cómo se mitigó.
6. **Recetas de modificación** — cambios frecuentes con pasos concretos.
7. **Checklist de QA** — pruebas manuales recomendadas.

## Cómo se organizaron los commits

Cada documento se añadió en un commit independiente, con el prefijo `docs:`. Esto permite:

- Revisar cada sección por separado.
- Revertir una documentación concreta sin afectar al resto.
- Mantener un historial legible en GitHub.

| Commit esperado | Documento |
| --- | --- |
| `docs: añadir índice de documentación técnica` | `docs/README.md` |
| `docs: detallar la sección Hero` | `docs/01-hero.md` |
| `docs: detallar la sección Historia` | `docs/02-historia.md` |
| `docs: detallar la sección Orígenes` | `docs/03-origenes.md` |
| `docs: detallar la sección Carta` | `docs/04-carta.md` |
| `docs: detallar la sección Preguntas frecuentes` | `docs/05-preguntas-frecuentes.md` |
| `docs: detallar la experiencia global` | `docs/06-experiencia-global.md` |
| `docs: detallar el carrito y las notificaciones` | `docs/07-carrito-y-notificaciones.md` |

> Si se añade una sección nueva a la landing, conviene crear su documento, enlazarlo en esta tabla y actualizar también el mapa general de `TECNICAS.md`.
