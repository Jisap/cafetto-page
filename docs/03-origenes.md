# 03 · Orígenes

> Galería horizontal que se recorre con scroll vertical: la sección se fija (`pin`) mientras las tarjetas se desplazan lateralmente. En móvil se sustituye por un carrusel táctil con `snap`.

---

## Ficha rápida

| Elemento | Valor |
| --- | --- |
| Componente | `src/components/sections/OrigenesSection.tsx` |
| Técnica principal | Scroll horizontal con `pin` + `scrub` + `gsap.matchMedia` |
| Técnicas secundarias | `quickTo` para skew por velocidad, `clamp`, `invalidateOnRefresh`, swipe nativo con `snap` |
| Dependencias | `gsap`, `ScrollTrigger`, `useIsomorphicLayoutEffect` |
| Breakpoint | `(min-width: 768px)` |
| Ancla | `#origenes` |
| Tipo | Client Component (`"use client"`) |

Es el patrón más reconocible de las webs de agencia: el usuario sigue haciendo scroll vertical, pero la sección permanece fija y su contenido se mueve en horizontal. La implementación tiene dos ramas muy distintas:

- **Desktop (≥ 768 px):** pin de GSAP + traducción horizontal calculada.
- **Móvil (< 768 px):** `overflow-x: auto` + `scroll-snap` nativo, sin pin.

---

## 1. Estructura de datos

```tsx
const ORIGENES = [
  {
    id: "etiopia",
    numero: "01",
    pais: "Etiopía",
    region: "Yirgacheffe",
    altitud: "1.800 – 2.200 m",
    proceso: "Lavado",
    notas: ["Jazmín", "Durazno", "Té negro"],
    descripcion: "La cuna del café...",
    color: "bg-roast",
    textColor: "text-crema",
    accentColor: "text-caramel",
  },
  // Colombia, Guatemala, Kenia...
];
```

| Campo | Uso |
| --- | --- |
| `id` | `key` de React |
| `numero` | Metadato superior izquierdo |
| `pais` | Titular de la tarjeta |
| `region`, `altitud` | Metadato superior |
| `proceso` | Metadato superior derecho |
| `notas` | Chips de cata |
| `descripcion` | Texto inferior |
| `color` | Fondo de la tarjeta (`bg-roast`, `bg-sage`, `bg-caramel`, `bg-espresso`) |
| `textColor` | Color del texto para garantizar contraste |
| `accentColor` | Reservado para acentos (no se usa en todos los campos) |

Los cuatro orígenes alternan fondos oscuros y uno claro (`bg-caramel` con `text-espresso`), lo que obliga a que cada tarjeta declare su propio par de colores en lugar de heredar uno global.

---

## 2. DOM y el detalle que hace posible el pin

```tsx
<section id="origenes" ref={sectionRef} className="bg-crema">
  {/* Cabecera */}
  <div className="mx-auto max-w-7xl px-6 pb-8 pt-24 md:px-12">
    ...
  </div>

  {/* Carril */}
  <div className="overflow-x-auto snap-x snap-mandatory md:overflow-visible">
    <div
      ref={trackRef}
      className="flex gap-4 px-6 pb-16 md:gap-6 md:px-12"
      style={{ width: "max-content" }}
    >
      {ORIGENES.map((origen) => (
        <article
          key={origen.id}
          data-origin-card
          data-cursor="Explorar"
          className="... w-[80vw] flex-shrink-0 snap-center ... md:w-[48vw] lg:w-[42vw]"
        >
          ...
        </article>
      ))}
    </div>
  </div>
</section>
```

### 2.1 `width: "max-content"`

El track debe ser más ancho que el viewport. `width: max-content` obliga a que el contenedor flex se expanda para alojar todas las tarjetas sin encogerlas ni hacer saltos de línea. Sin esto, `scrollWidth` sería igual a `clientWidth` y el cálculo del desplazamiento daría `0`.

### 2.2 `overflow-x-auto` en móvil, `overflow-visible` en desktop

- **Móvil:** el wrapper crea un contenedor de scroll horizontal nativo. Las tarjetas usan `snap-center` y el contenedor `snap-x snap-mandatory`.
- **Desktop:** `md:overflow-visible` desactiva ese scroll nativo para que GSAP pueda mover el track libremente. Si se dejara `overflow-x: auto` en desktop, el track quedaría recortado y el pin no funcionaría como se espera.

### 2.3 La sección **no** puede tener `overflow-hidden`

Regla crítica de ScrollTrigger:

> Nunca pongas `overflow-hidden` en el elemento que se va a pinar ni en sus ancestros directos.

El pin mueve el elemento fuera de su posición original usando transforms y, en algunos casos, `position: fixed`. Un `overflow: hidden` en la sección o en un padre podría recortarlo o romper el cálculo. Aquí la sección solo tiene `bg-crema`.

---

## 3. La técnica de pin + desplazamiento horizontal

### 3.1 Código completo

```tsx
useIsomorphicLayoutEffect(() => {
  const section = sectionRef.current;
  const track = trackRef.current;
  if (!section || !track) return;

  const ctx = gsap.context(() => {
    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px)", () => {
      const getX = () => -(track.scrollWidth - window.innerWidth);

      const cards = track.querySelectorAll("[data-origin-card]");
      const skewTo = gsap.quickTo(cards, "skewX", {
        duration: 0.4,
        ease: "power3.out",
      });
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
          onUpdate: (self) => {
            const skew = clampSkew(self.getVelocity() / -300);
            skewTo(skew);
          },
        },
      });

      return () => {
        gsap.set(track, { x: 0 });
        gsap.set(cards, { skewX: 0 });
      };
    });
  }, sectionRef);

  return () => ctx.revert();
}, []);
```

### 3.2 Qué hace cada opción

| Opción | Valor | Función |
| --- | --- | --- |
| `trigger` | `section` | La sección completa activa el pin |
| `start` | `"top top"` | Empieza cuando la sección toca el borde superior |
| `end` | función | Se recalcula en resize |
| `pin` | `true` | Fija la sección mientras dura el trigger |
| `scrub` | `1` | Ata la animación al scroll con 1 s de suavizado |
| `anticipatePin` | `1` | Evita el salto visual al activarse el pin |
| `invalidateOnRefresh` | `true` | Recalcula `x` y `end` al cambiar el viewport |
| `onUpdate` | callback | Calcula el skew según la velocidad |
| `ease` | `"none"` | Movimiento 1:1 con el scroll |

### 3.3 Cálculo del recorrido

```tsx
const getX = () => -(track.scrollWidth - window.innerWidth);
```

- `track.scrollWidth` es el ancho total del contenido (las cuatro tarjetas + gaps + padding).
- `window.innerWidth` es el ancho visible.
- La diferencia es exactamente lo que hay que desplazar para que el final del track coincida con el borde derecho del viewport.
- El signo negativo mueve el track hacia la izquierda.

Ejemplo hipotético:

| Medida | Valor |
| --- | --- |
| Ancho del track | 2.800 px |
| Ancho del viewport | 1.440 px |
| `x` final | `-(2.800 − 1.440) = -1.360 px` |
| `end` | `+= 1.360 × 1.5 = 2.040 px` de scroll vertical |

El `1.5` es una decisión de diseño: alarga el recorrido para que el desplazamiento se sienta pausado y editorial, en lugar de terminar en dos golpes de rueda.

### 3.4 Por qué `x` y `end` son funciones

```tsx
x: getX,
end: () => `+=${(track.scrollWidth - window.innerWidth) * 1.5}`,
```

Si se calcularan una sola vez al montar:

- Un resize dejaría el track a medio camino o con huecos.
- Un cambio de orientación en tablet rompería el final.
- La carga de fuentes podría cambiar el ancho de las tarjetas y desajustar el cálculo.

Con funciones + `invalidateOnRefresh: true`, GSAP vuelve a evaluarlas en cada `refresh()` (resize, cambio de fuente, cambio de altura del body).

### 3.5 Cómo funciona el pin por dentro

1. ScrollTrigger envuelve la sección en un **pin-spacer** que reserva la altura equivalente al recorrido.
2. Al llegar a `start`, la sección se fija en pantalla.
3. Durante el recorrido, el progreso `0 → 1` se mapea a `x: 0 → getX()`.
4. Al llegar a `end`, la sección se libera y el documento continúa.

`anticipatePin: 1` hace que el pin se active un poco antes para compensar el retraso de un frame y evitar el “salto” típico al entrar en la sección.

---

## 4. Skew dinámico por velocidad

### 4.1 Idea

Mientras el carril se mueve, las tarjetas se inclinan ligeramente en la dirección del movimiento. Es un detalle sutil que aporta sensación de inercia y velocidad.

```tsx
const cards = track.querySelectorAll("[data-origin-card]");

const skewTo = gsap.quickTo(cards, "skewX", {
  duration: 0.4,
  ease: "power3.out",
});

const clampSkew = gsap.utils.clamp(-8, 8);

onUpdate: (self) => {
  const skew = clampSkew(self.getVelocity() / -300);
  skewTo(skew);
},
```

### 4.2 Por qué `quickTo`

`onUpdate` se dispara muchas veces por segundo. Usar `gsap.to` en cada llamada crearía un tween nuevo cada vez. `quickTo` reutiliza una función de interpolación y solo actualiza el valor objetivo:

- Sin allocations por frame.
- Sin tweens acumulados.
- Respuesta fluida a 60 fps.

### 4.3 El cálculo

- `self.getVelocity()` devuelve píxeles por segundo.
- Se divide entre `-300` para normalizar a una escala manejable.
- `clamp(-8, 8)` limita el ángulo a ±8°, evitando inclinaciones exageradas.
- La dirección negativa invierte el signo para que la inclinación acompañe el movimiento.

---

## 5. `gsap.matchMedia` en lugar de `ScrollTrigger.matchMedia`

`ScrollTrigger.matchMedia` está deprecado desde GSAP 3.11. La API actual es `gsap.matchMedia()`:

```tsx
const mm = gsap.matchMedia();

mm.add("(min-width: 768px)", () => {
  // animaciones desktop
  return () => {
    // cleanup al salir del breakpoint
  };
});
```

Ventajas:

- Crea y destruye las animaciones automáticamente al cruzar el breakpoint.
- El callback de retorno permite resetear el estado (`x: 0`, `skewX: 0`).
- Se integra con `gsap.context`, por lo que `ctx.revert()` limpia todo.
- Evita que el pin se ejecute en móvil.

El cleanup del breakpoint es especialmente importante: si el usuario reduce la ventana de desktop a móvil, el track podría quedarse desplazado y las tarjetas inclinadas. Los `gsap.set` lo devuelven al estado base.

---

## 6. Móvil: swipe nativo con `snap`

```tsx
<div className="overflow-x-auto snap-x snap-mandatory md:overflow-visible">
  <div className="flex gap-4 px-6 pb-16 ..." style={{ width: "max-content" }}>
    <article className="w-[80vw] flex-shrink-0 snap-center ..." />
  </div>
</div>
```

| Clase | Función |
| --- | --- |
| `overflow-x-auto` | Scroll horizontal táctil |
| `snap-x snap-mandatory` | Cada gesto encaja en una tarjeta |
| `snap-center` | La tarjeta se centra al detenerse |
| `w-[80vw]` | Deja ver parte de la siguiente tarjeta como pista visual |
| `flex-shrink-0` | Evita que las tarjetas se compriman |

En móvil no se registra ningún `ScrollTrigger` de pin: el desplazamiento horizontal lo gestiona el navegador, con inercia y snapping nativos. Es más fluido y accesible que simular un carrusel con JS.

El texto de ayuda cambia según el breakpoint:

```tsx
<p className="... md:hidden">← Desliza para explorar</p>
<p className="... hidden md:block">Scroll para explorar →</p>
```

---

## 7. Diseño de las tarjetas

```tsx
<article
  data-origin-card
  data-cursor="Explorar"
  className="flex w-[80vw] flex-shrink-0 snap-center flex-col justify-between rounded-2xl p-8 will-change-transform md:w-[48vw] lg:w-[42vw]"
  style={{ minHeight: "65vh" }}
>
```

- **`flex flex-col justify-between`**: cabecera arriba, país/región al centro, notas y descripción abajo.
- **`minHeight: 65vh`**: todas las tarjetas tienen una altura mínima común, evitando saltos entre orígenes con textos de distinta longitud.
- **`will-change-transform`**: el track y las tarjetas se animan; la pista de GPU es razonable.
- **`data-cursor="Explorar"`**: el cursor global se expande con la etiqueta “Explorar”.
- **Chips de notas**: `rounded-full border border-current`, heredan el color del texto.
- **Fondos**: `bg-roast`, `bg-sage`, `bg-caramel`, `bg-espresso`; cada uno declara su `textColor` para mantener contraste.

---

## 8. Accesibilidad

| Aspecto | Estado |
| --- | --- |
| Estructura semántica | `<section>`, `<h2>`, `<article>`, `<h3>` |
| Contenido | Todo el texto está en el DOM; nada depende de hover |
| Navegación por teclado | El scroll vertical mueve el carril; las tarjetas no son interactivas |
| Lectores de pantalla | Leen las cuatro tarjetas en orden |
| Instrucción | Texto visible “Scroll/Desliza para explorar” |
| Cursor | Decorativo, `aria-hidden` en el componente global |
| Movimiento reducido | **Pendiente**: la sección no comprueba `prefers-reduced-motion` |

### 8.1 Punto pendiente: `prefers-reduced-motion`

`OrigenesSection` **no** consulta `prefers-reduced-motion`. El pin y el desplazamiento horizontal siguen activos aunque el usuario pida reducir movimiento. Para cumplir de forma estricta:

```tsx
mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
  // pin + scroll horizontal
});
```

Con esa condición, un usuario con reduced motion vería el carril con scroll horizontal nativo (`overflow-x-auto`) también en desktop, sin pin. Es la alternativa más segura.

---

## 9. Rendimiento

| Técnica | Beneficio |
| --- | --- |
| Un solo tween para el track | Menos trabajo que animar cada tarjeta |
| `quickTo` para skew | Sin allocations por evento |
| `clamp` | Evita ángulos extremos y cálculos fuera de rango |
| `will-change-transform` | Promueve el track a una capa de GPU |
| `gsap.matchMedia` | El pin no existe en móvil |
| `invalidateOnRefresh` | Sin recálculos manuales en resize |
| Sin estado de React | Cero re-renders durante el scroll |
| Sin imágenes | Las tarjetas son puro DOM/CSS |

El coste principal es el pin: GSAP crea un pin-spacer y mantiene la sección fija. Es una operación bien optimizada, pero conviene no abusar de múltiples secciones pinadas en la misma página.

---

## 10. Recetas de modificación

### Añadir un origen nuevo

1. Añade un objeto a `ORIGENES` con un `id` único.
2. Elige `color` y `textColor` con contraste suficiente.
3. El ancho del track y el `x` se recalculan solos.
4. Revisa el pin en desktop y el snap en móvil.

### Cambiar la velocidad del recorrido

Modifica el multiplicador de `end`:

```tsx
end: () => `+=${(track.scrollWidth - window.innerWidth) * 1.5}`,
```

- `1` = recorrido más corto y rápido.
- `1.5` = actual, pausado.
- `2` = más lento y editorial.

También puedes ajustar `scrub` (`1` actual) para más o menos inercia.

### Cambiar el tamaño de las tarjetas

Modifica `w-[80vw]`, `md:w-[48vw]`, `lg:w-[42vw]` y `minHeight`. Al cambiar anchos, el `scrollWidth` se recalcula y el recorrido se ajusta automáticamente.

### Cambiar el breakpoint

Sustituye `(min-width: 768px)` por otro valor. Recuerda alinear las clases `md:` de Tailwind con el nuevo breakpoint para que el `overflow` cambie en el mismo punto.

### Desactivar el pin y usar solo scroll horizontal nativo

Elimina el `gsap.to` y deja el wrapper con `overflow-x-auto` en todos los tamaños. Es la opción más accesible y la recomendada para reduced motion.

### Cambiar el skew

Ajusta el divisor `-300` y el `clamp(-8, 8)`:

- Divisor mayor (por ejemplo `-500`): menos inclinación para la misma velocidad.
- `clamp(-4, 4)`: efecto más sutil.
- `clamp(-12, 12)`: más dramático.

### Resetear el skew al detenerse

Añade un callback que devuelva el skew a 0 cuando el scroll se detenga. Una opción es `onScrubComplete` o un debounce propio:

```tsx
onUpdate: (self) => {
  skewTo(clampSkew(self.getVelocity() / -300));
},
onScrubComplete: () => skewTo(0),
```

> Verifica el comportamiento con la versión de GSAP instalada; `onScrubComplete` está pensado para el final del scrub, no para cada pausa.

---

## 11. Checklist de QA

- [ ] En desktop, la sección se fija y las tarjetas se desplazan en horizontal.
- [ ] El final del track coincide con el borde derecho del viewport, sin hueco ni corte.
- [ ] Al hacer resize, el recorrido se recalcula y no quedan tarjetas cortadas.
- [ ] Al reducir la ventana por debajo de 768 px, el pin desaparece y el track vuelve a `x: 0`.
- [ ] En móvil, el swipe funciona con inercia y snapping.
- [ ] El texto de ayuda cambia entre “Desliza” y “Scroll”.
- [ ] Las tarjetas tienen alturas coherentes entre sí.
- [ ] El skew no supera ±8° ni se queda pegado al soltar el scroll.
- [ ] La sección no tiene `overflow-hidden` que rompa el pin.
- [ ] No hay scroll horizontal en el `body`.
- [ ] Los cuatro orígenes se leen en orden en un lector de pantalla.
- [ ] Con `prefers-reduced-motion`, el comportamiento es aceptable (actualmente pendiente de mejora).
- [ ] Tras navegar fuera y volver, el pin no se duplica y el track arranca en `x: 0`.
- [ ] La consola no muestra warnings de ScrollTrigger.

---

## 12. Limitaciones conocidas

- **No respeta `prefers-reduced-motion`:** el pin sigue activo. Es la deuda técnica más importante de la sección.
- **Skew residual:** si el scroll se detiene bruscamente, el último valor de velocidad puede dejar una inclinación mínima; no hay un tween explícito de retorno a 0.
- **Una sola dirección:** el recorrido es de izquierda a derecha (track hacia la izquierda). No hay soporte para invertir el sentido.
- **Sin controles de teclado dedicados:** el carril no tiene botones “anterior/siguiente”; se depende del scroll vertical.
- **Sin imágenes:** el diseño es tipográfico; si se añaden imágenes, habrá que reservar dimensiones para evitar cambios de `scrollWidth` tras la carga.
- **Dependencia del ancho real:** `scrollWidth` incluye padding y gaps; cambios en el diseño de las tarjetas afectan directamente al recorrido.
