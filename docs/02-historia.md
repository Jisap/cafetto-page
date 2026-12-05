# 02 · Historia

> Sección editorial de texto largo que se “ilumina” palabra por palabra a medida que el usuario hace scroll.

---

## Ficha rápida

| Elemento | Valor |
| --- | --- |
| Componente | `src/components/sections/HistoriaSection.tsx` |
| Técnica principal | Un `ScrollTrigger` independiente por palabra con `scrub` |
| Dependencias | `gsap`, `ScrollTrigger`, `useIsomorphicLayoutEffect` |
| Texto | `HISTORIA_TEXT` (67 palabras) |
| Tipo | Client Component (`"use client"`) |
| Ancla | `#historia` |

La sección no anima un bloque completo: anima **cada palabra de forma individual**, con su propio punto de entrada y salida del viewport. Ese detalle es lo que produce la sensación de que el texto se va “encendiendo” a la velocidad exacta del scroll.

---

## 1. Estructura de la sección

```tsx
<section id="historia" ref={sectionRef} className="mx-auto max-w-7xl px-6 py-32 md:px-12 md:py-48">
  {/* Cabecera: 02 / Historia + línea */}
  <div className="mb-16 flex items-center gap-6">
    <span className="font-mono text-xs uppercase tracking-widest text-roast/60">
      02 / Historia
    </span>
    <span aria-hidden="true" className="h-px flex-1 bg-espresso/10" />
  </div>

  {/* Título fijo */}
  <h2 className="mb-16 max-w-sm font-serif text-4xl italic leading-tight text-espresso md:text-5xl">
    De la semilla<br />a tu taza
  </h2>

  {/* Párrafo animado */}
  <p ref={textRef} aria-label={HISTORIA_TEXT} className="...">
    {words.map(...)}
  </p>

  {/* Dato editorial */}
  <div className="mt-20 ... border-t ...">
    <span className="font-serif text-6xl italic text-caramel">4</span>
    ...
  </div>
</section>
```

Solo el párrafo central está animado. El título y el dato lateral son estáticos para mantener un punto de referencia visual estable.

---

## 2. División del texto: servidor primero, animación después

### 2.1 El texto como constante

```tsx
const HISTORIA_TEXT =
  "Cafetto nació de una obsesión simple: entender por qué una misma semilla sabe diferente según cómo y dónde crece, cómo se recoge y cómo se tuesta. Visitamos fincas en Etiopía, Colombia y Guatemala. Hablamos con los productores. Aprendimos que el café no se hace en la cafetería, se hace en la tierra. Hoy tostamos en pequeños lotes para preservar cada matiz que el productor cultivó durante meses.";

// 67 palabras
const words = HISTORIA_TEXT.split(" ");
```

La división ocurre en el render, **no en un efecto de cliente**. Esto es importante:

- El HTML del servidor ya contiene los 67 spans correctamente estructurados.
- No hay cambio de layout entre el HTML del servidor y el primer render del cliente.
- No se necesita `useState` ni un efecto para construir el texto.
- El texto completo está disponible aunque JavaScript falle o tarde en cargar.

### 2.2 Marcado de cada palabra

```tsx
{words.map((word, i) => (
  <span key={`historia-word-${i}`} className="inline-block">
    <span data-word className="inline-block will-change-[opacity,color]">
      {word}
    </span>
    {i < words.length - 1 ? "\u00A0" : ""}
  </span>
))}
```

| Detalle | Motivo |
| --- | --- |
| `inline-block` en el span exterior | `opacity` y `color` no se comportan igual en elementos `inline` en todos los navegadores |
| `data-word` | Selector estable para GSAP, independiente de clases |
| `will-change-[opacity,color]` | Promueve la capa y anticipa al navegador qué propiedades cambiarán |
| `\u00A0` (NBSP) | Evita que el navegador colapse el espacio entre spans `inline-block` |
| Clave por índice | El texto es estático; el índice es estable y único |

> El `will-change` se aplica a las 67 palabras. Es aceptable porque son elementos pequeños y la propiedad está acotada, pero conviene no añadirlo a cientos de nodos más.

---

## 3. La técnica: un `ScrollTrigger` por palabra

### 3.1 Código completo

```tsx
useIsomorphicLayoutEffect(() => {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const ctx = gsap.context(() => {
    const words = textRef.current?.querySelectorAll("[data-word]");
    if (!words?.length) return;

    if (prefersReducedMotion) {
      gsap.set(words, { opacity: 1, color: "var(--color-espresso)" });
      return;
    }

    words.forEach((word) => {
      gsap.fromTo(
        word,
        { opacity: 0.12, color: "var(--color-roast)" },
        {
          opacity: 1,
          color: "var(--color-espresso)",
          ease: "none",
          scrollTrigger: {
            trigger: word,
            start: "top 88%",
            end: "top 50%",
            scrub: 0.5,
          },
        }
      );
    });
  }, sectionRef);

  return () => ctx.revert();
}, []);
```

### 3.2 Diagrama de disparo

Para cada palabra, el trigger es **la propia palabra**:

```
Viewport
┌──────────────────────────────┐  ← top 0%
│                              │
│                              │
│                              │
│         (espacio)            │
│                              │
│──────────────────────────────│  ← top 50%   → palabra totalmente iluminada
│                              │
│──────────────────────────────│  ← top 88%   → palabra empieza a iluminarse
│                              │
│   palabra actual             │
└──────────────────────────────┘  ← top 100%
```

- `start: "top 88%"`: cuando el borde superior de la palabra entra en el 88 % del viewport (cerca del borde inferior). La palabra empieza a iluminarse.
- `end: "top 50%"`: cuando el borde superior de la palabra llega al 50 % del viewport. La palabra ya está totalmente iluminada.
- `scrub: 0.5`: el progreso está ligado al scroll con medio segundo de suavizado.

Como cada palabra está en una posición vertical distinta, cada una cruza esos umbrales en un momento diferente. El resultado es un frente de iluminación que avanza con el scroll.

### 3.3 Por qué no un único tween con `stagger`

Alternativa ingenua:

```tsx
gsap.to(words, {
  opacity: 1,
  stagger: 0.05,
  scrollTrigger: { trigger: textRef.current, scrub: true, ... },
});
```

Problemas:

- Todas las palabras comparten el mismo trigger y, por tanto, el mismo progreso global.
- El `stagger` distribuye el efecto en el **tiempo de la animación**, no en la posición real de cada palabra.
- Si el texto cambia de longitud o de altura, el ritmo deja de coincidir con la lectura.
- Un texto de 3 líneas y otro de 10 necesitarían configuraciones distintas.

Con un trigger por palabra:

- El efecto sigue la geometría real del documento.
- Funciona igual con cualquier longitud de texto.
- El ritmo se mantiene aunque cambie el ancho de la columna o la tipografía.
- Cada palabra tiene su propio estado de entrada y salida.

El coste es un mayor número de `ScrollTrigger` (67). GSAP está diseñado para manejar cientos de triggers; aun así, es un dato a tener en cuenta si el texto creciera mucho.

### 3.4 Por qué `scrub: 0.5`

| Valor | Efecto |
| --- | --- |
| `scrub: true` | Respuesta inmediata, puede sentirse nervioso |
| `scrub: 0.5` | Suavizado corto, sensación natural de lectura |
| `scrub: 1` o más | Inercia notable; el texto va “por detrás” del scroll |

`0.5` es el punto medio: el texto responde rápido, pero no se sacude con cada tick de rueda.

### 3.5 La animación de color

Las palabras arrancan en `opacity: 0.12` y color `roast` (marrón claro) y terminan en `opacity: 1` y color `espresso`. La animación conjunta produce un efecto de “tinta que se asienta”:

- **Opacidad:** la palabra gana presencia.
- **Color:** pasa de un tono apagado a un tono de alto contraste.
- **`ease: "none"`:** imprescindible con `scrub` para que el avance sea 1:1 con el scroll.

Los colores se referencian con las custom properties del tema:

```tsx
color: "var(--color-roast)"     // inicio
color: "var(--color-espresso)"  // final
```

Así la animación sigue la paleta definida en `globals.css` y no queda acoplada a valores hexadecimales repetidos.

---

## 4. Fallback de movimiento reducido

```tsx
if (prefersReducedMotion) {
  gsap.set(words, { opacity: 1, color: "var(--color-espresso)" });
  return;
}
```

Con `prefers-reduced-motion: reduce`:

- **No se crea ningún `ScrollTrigger`.**
- Se aplica directamente el estado final: todas las palabras visibles y en color espresso.
- El texto sigue siendo legible y semánticamente completo.

Esto es importante porque el estado inicial (`opacity: 0.12`) está definido **solo dentro de GSAP**. Sin el fallback, el CSS base del párrafo es `text-roast/20`, pero las palabras podrían quedarse en el estado inicial si el usuario no hace scroll. El `gsap.set` garantiza el estado final.

> El estado inicial visual del párrafo (`text-roast/20`) actúa como respaldo antes de que GSAP tome el control. Si JavaScript no se ejecuta, el texto se ve tenue pero legible.

---

## 5. Accesibilidad

| Aspecto | Implementación |
| --- | --- |
| Texto completo | `aria-label={HISTORIA_TEXT}` en el `<p>` |
| Fragmentación | Los spans no añaden semántica; el lector usa el `aria-label` del padre |
| Movimiento reducido | Estado final aplicado con `gsap.set`, sin triggers |
| Contraste | El estado final usa espresso sobre crema |
| Legibilidad sin JS | El texto está en el HTML desde el servidor |
| Espaciado | NBSP preserva los espacios entre palabras |

Sin `aria-label`, un lector de pantalla podría leer las 67 palabras como nodos separados, con pausas y sin entonación natural. El `aria-label` sustituye el contenido fragmentado por la frase completa.

---

## 6. Rendimiento

| Técnica | Impacto |
| --- | --- |
| División en render (no en efecto) | Evita layout shift y trabajo extra en cliente |
| `will-change` acotado | Promueve capas solo donde se anima |
| `ease: none` + `scrub` | Sin cálculos de easing por frame |
| Animación de `opacity` y `color` | Propiedades relativamente baratas; `color` provoca repaint, pero en texto pequeño es aceptable |
| `gsap.context` | Limpieza en bloque de los 67 triggers |
| Sin estado de React | Cero re-renders durante el scroll |
| Un solo ticker | GSAP comparte el loop con Lenis y el resto de animaciones |

**Consideración:** animar `color` no es una propiedad compuesta por GPU; genera repintado. En 67 palabras pequeñas el coste es bajo, pero si el texto creciera mucho o se animara en un párrafo enorme, sería preferible animar solo `opacity` o usar una máscara de color.

---

## 7. Limpieza y Strict Mode

```tsx
const ctx = gsap.context(() => { ... }, sectionRef);
return () => ctx.revert();
```

`ctx.revert()`:

- Elimina los 67 `ScrollTrigger`.
- Revierte los estilos inline aplicados por GSAP.
- Evita que queden triggers apuntando a nodos desmontados tras una navegación SPA.
- Hace que el doble montaje de React Strict Mode no duplique animaciones.

---

## 8. Interacción con el resto del sistema

- **Lenis:** el `scrub` lee la posición suavizada porque `SmoothScrollProvider` sincroniza Lenis con `ScrollTrigger.update`.
- **Fuentes web:** `SmoothScrollProvider` refresca `ScrollTrigger` cuando `document.fonts.ready` se resuelve, recalculando las posiciones de las palabras tras la carga de Instrument Serif.
- **Tema por sección:** `SectionThemeTrigger` cambia `--background`/`--foreground`, pero los colores de las palabras usan `--color-roast` y `--color-espresso`, que son estables.
- **Resize:** un `ResizeObserver` sobre el `body` refresca los triggers con debounce de 150 ms.

---

## 9. Recetas de modificación

### Cambiar el texto

Edita `HISTORIA_TEXT`. El número de palabras y los triggers se recalculan automáticamente. No hace falta tocar el JSX.

### Hacer que la iluminación empiece antes o después

Ajusta `start` y `end`:

- Más temprano: `start: "top 95%"`, `end: "top 60%"`.
- Más tarde: `start: "top 75%"`, `end: "top 40%"`.
- Rango más largo: separa `start` y `end` (por ejemplo `95%` → `35%`).
- Rango más corto: acércalos (por ejemplo `85%` → `70%`).

Mantén siempre `start` con un porcentaje mayor que `end` (más abajo en la pantalla), porque el scroll avanza de abajo hacia arriba.

### Cambiar el suavizado

Modifica `scrub: 0.5`. Valores más altos hacen que el texto vaya más rezagado respecto al scroll.

### Cambiar el estado inicial

Modifica `opacity: 0.12` y `color: "var(--color-roast)"`. Si usas opacidades muy bajas, revisa el contraste del estado inicial; el texto sigue siendo contenido informativo.

### Cambiar el color final

Usa otra custom property de la paleta (`--color-caramel`, `--color-sage`, etc.) o un valor hexadecimal. Evita duplicar el color si ya existe un token.

### Animar solo opacidad (más rendimiento)

Elimina la propiedad `color` del `fromTo` y deja que el color lo controle el CSS. El efecto sigue funcionando y se reduce el repintado.

### Desactivar la animación por completo

Elimina el `useIsomorphicLayoutEffect` o añade una condición. El texto se verá con el color base del párrafo (`text-roast/20`), así que en ese caso conviene cambiar la clase a `text-espresso`.

---

## 10. Checklist de QA

- [ ] El texto completo aparece en el HTML del servidor.
- [ ] Las palabras no pierden los espacios entre ellas.
- [ ] Cada palabra se ilumina a su debido tiempo al bajar.
- [ ] Al subir, las palabras vuelven a su estado inicial de forma coherente.
- [ ] Con `prefers-reduced-motion: reduce`, todo el texto está visible desde el principio.
- [ ] Sin JavaScript, el texto sigue siendo legible (aunque tenue).
- [ ] Un lector de pantalla lee la frase completa, no palabra por palabra.
- [ ] Al cambiar el ancho de la ventana, los triggers se recalculan y el efecto sigue alineado.
- [ ] Tras navegar a otra página y volver, no hay triggers duplicados.
- [ ] El efecto no provoca saltos de layout.
- [ ] En móvil, el ritmo de iluminación sigue siendo legible.
- [ ] La consola no muestra warnings de hidratación.

---

## 11. Limitaciones conocidas

- **67 `ScrollTrigger`:** es un número alto, aunque asumible. Si el texto se multiplicara por diez, habría que considerar un enfoque por líneas o un único trigger con progreso mapeado.
- **Animación de `color`:** provoca repintado. En este tamaño es aceptable, pero no es la opción más barata.
- **Dependencia de la posición real:** si se cambia el layout de la sección (por ejemplo, a columnas), los umbrales siguen funcionando pero el ritmo visual cambia.
- **Estado inicial en CSS tenue:** sin JS, el texto se ve con `text-roast/20`. Es legible, pero no es el estado final.
- **No hay animación de entrada de la sección:** el título y el dato lateral aparecen estáticos; el foco técnico está en el párrafo.
