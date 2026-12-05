# 05 · Preguntas frecuentes

> Acordeón editorial con animación de `height: "auto"`, montaje/desmontaje con `AnimatePresence` y rotación del icono.

---

## Ficha rápida

| Elemento | Valor |
| --- | --- |
| Componente | `src/components/sections/FaqSection.tsx` |
| Técnica principal | Acordeón con `height: "auto"` animado por Motion |
| Técnicas secundarias | `AnimatePresence`, `initial={false}`, rotación del icono, `aria-expanded` |
| Dependencias | `motion/react` |
| Preguntas | 5 |
| Ancla | `#faqs` |
| Tipo | Client Component (`"use client"`) |

La sección es deliberadamente sencilla: un único estado (`openIndex`) y una animación de altura que Motion resuelve sin los hacks clásicos de `max-height`.

---

## 1. Datos

```tsx
const FAQS = [
  {
    question: "¿Cada cuánto tostáis vuestros lotes?",
    answer: "Tostamos todos los martes y jueves en lotes pequeños de 12 kg...",
  },
  {
    question: "¿Qué diferencia hay entre proceso lavado, honey y natural?",
    answer: "El proceso define cómo se separa la semilla del fruto...",
  },
  {
    question: "¿Moléis el café en tienda según mi cafetera?",
    answer: "Sí. Aunque recomendamos moler justo antes de preparar...",
  },
  {
    question: "¿Tenéis opciones sin cafeína de especialidad?",
    answer: "Trabajamos un lote colombiano descafeinado mediante el método Sugarcane...",
  },
  {
    question: "¿Se puede reservar mesa o venir a catar?",
    answer: "La barra funciona por orden de llegada, pero los sábados...",
  },
];
```

Los datos viven en el mismo archivo y no se comparten con otras secciones. Si en el futuro se reutilizan (por ejemplo, en una página de ayuda), conviene moverlos a `src/lib/`.

---

## 2. Estado

```tsx
const [openIndex, setOpenIndex] = useState<number | null>(0);
```

| Valor | Significado |
| --- | --- |
| `0` | La primera pregunta está abierta al cargar |
| `3` | La cuarta pregunta está abierta |
| `null` | Todas cerradas |

La sección es un **acordeón de una sola pregunta abierta**: al abrir una, se cierra la anterior. Si se quisiera permitir varias abiertas, el estado sería un `Set<number>` o un array de índices.

### 2.1 Toggle

```tsx
onClick={() => setOpenIndex(isOpen ? null : index)}
```

- Si la pregunta ya está abierta, se cierra (`null`).
- Si está cerrada, se abre y cierra cualquier otra.

---

## 3. Estructura

```tsx
<section id="faqs" className="mx-auto max-w-5xl px-6 py-32 md:px-12">
  <div className="mb-14">
    <span className="font-mono text-xs uppercase tracking-widest text-roast/60">
      05 / Preguntas frecuentes
    </span>
    <h2 className="mt-4 font-serif text-5xl italic leading-tight text-espresso md:text-6xl">
      Todo sobre nuestro grano
    </h2>
  </div>

  <div className="divide-y divide-espresso/15 border-y border-espresso/15">
    {FAQS.map((faq, index) => {
      const isOpen = openIndex === index;
      return (
        <div key={faq.question} className="py-6">
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setOpenIndex(isOpen ? null : index)}
            className="flex w-full items-center justify-between gap-6 text-left"
          >
            <span className="font-serif text-2xl italic text-espresso md:text-3xl">
              {faq.question}
            </span>
            <motion.span
              animate={{ rotate: isOpen ? 45 : 0 }}
              transition={{ duration: 0.25, ease: EASE_SMOOTH }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-espresso/20 font-mono text-lg text-espresso"
            >
              +
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {isOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.35, ease: EASE_SMOOTH }}
                className="overflow-hidden"
              >
                <p className="pt-4 pr-12 text-base leading-relaxed text-roast/80">
                  {faq.answer}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    })}
  </div>
</section>
```

### 3.1 Detalles de diseño

| Clase | Función |
| --- | --- |
| `divide-y divide-espresso/15` | Separadores entre preguntas |
| `border-y border-espresso/15` | Línea superior e inferior del bloque |
| `py-6` | Espacio vertical por pregunta |
| `text-left` | El botón ocupa todo el ancho pero el texto se alinea a la izquierda |
| `gap-6` | Separación entre pregunta e icono |
| `pr-12` | La respuesta no se pega al borde derecho |
| `shrink-0` | El icono no se comprime cuando la pregunta es larga |

---

## 4. La técnica: `height: "auto"`

### 4.1 El problema clásico

En CSS no se puede transicionar directamente entre `height: 0` y `height: auto`, porque `auto` no es un valor numérico interpolable. Los hacks habituales son:

- `max-height: 0 → 9999px`: la duración no coincide con el contenido real y la animación se acelera o se corta.
- Medir la altura con JS y aplicarla inline: funciona, pero requiere refs, `ResizeObserver` y cleanup.
- `grid-template-rows: 0fr → 1fr`: moderna y eficiente, pero no es lo que se usa aquí.

### 4.2 La solución de Motion

```tsx
<motion.div
  initial={{ height: 0, opacity: 0 }}
  animate={{ height: "auto", opacity: 1 }}
  exit={{ height: 0, opacity: 0 }}
  transition={{ duration: 0.35, ease: EASE_SMOOTH }}
  className="overflow-hidden"
/>
```

Motion:

1. Mide la altura real del contenido (`scrollHeight`) cuando se monta.
2. Anima desde `0` hasta ese valor numérico.
3. Al terminar, aplica `height: auto` para que el panel se adapte si el contenido cambia (por ejemplo, al rotar el móvil).
4. En la salida, vuelve a medir y anima de la altura actual a `0`.

`overflow-hidden` es obligatorio: sin él, el contenido se vería fuera del panel mientras la altura es 0.

### 4.3 Por qué también se anima `opacity`

`height` por sí solo produce un efecto de “persiana”. La opacidad añade un fade suave que evita que el texto aparezca recortado o “duro” durante los primeros milisegundos.

### 4.4 `AnimatePresence` e `initial={false}`

```tsx
<AnimatePresence initial={false}>
  {isOpen && <motion.div ... />}
</AnimatePresence>
```

| Propiedad | Función |
| --- | --- |
| `AnimatePresence` | Permite que el panel tenga animación de salida antes de desmontarse |
| `initial={false}` | El primer render no anima; la primera pregunta aparece ya abierta |

Sin `AnimatePresence`, al cerrar el panel desaparecería instantáneamente: React lo elimina del DOM y no hay oportunidad de animar `exit`.

Sin `initial={false}`, la primera pregunta (abierta por defecto) ejecutaría una animación de entrada al cargar la página, lo que distraería del Hero y del preloader.

### 4.5 Timing

```tsx
transition={{ duration: 0.35, ease: EASE_SMOOTH }}
```

`EASE_SMOOTH` es `[0.22, 1, 0.36, 1]`: un ease-out suave. `0.35 s` es suficientemente rápido para sentirse responsivo y suficientemente lento para que el contenido no “aparezca de golpe”.

---

## 5. Rotación del icono

```tsx
<motion.span
  animate={{ rotate: isOpen ? 45 : 0 }}
  transition={{ duration: 0.25, ease: EASE_SMOOTH }}
>
  +
</motion.span>
```

El `+` rota 45° y se convierte visualmente en una `×`. Es una solución sin cambiar el carácter ni cargar un icono:

| Estado | Rotación | Percepción |
| --- | --- | --- |
| Cerrado | `0°` | “+” = abrir |
| Abierto | `45°` | “×” = cerrar |

La rotación es independiente de la altura y usa una duración ligeramente menor (`0.25 s`) para que el icono termine antes que el panel.

---

## 6. Accesibilidad

| Aspecto | Implementación |
| --- | --- |
| Control | `<button type="button">` nativo |
| Estado | `aria-expanded={isOpen}` |
| Texto | La pregunta es el contenido del botón |
| Teclado | Enter/Espacio activan el botón |
| Panel | Sin `role="region"` ni `aria-controls` (pendiente) |
| Movimiento reducido | MotionConfig global desactiva las animaciones |
| Semántica | La pregunta es un `<span>`, no un heading (pendiente) |

### 6.1 Mejoras recomendadas

Para cumplir al 100 % el patrón de disclosure:

```tsx
<button
  id={`faq-trigger-${index}`}
  aria-expanded={isOpen}
  aria-controls={`faq-panel-${index}`}
>
  ...
</button>

<motion.div
  id={`faq-panel-${index}`}
  role="region"
  aria-labelledby={`faq-trigger-${index}`}
>
```

Además, envolver cada pregunta en un `<h3>` mejora la navegación por encabezados. Hoy la jerarquía es `h2` de sección y luego texto, sin `h3` intermedios.

### 6.2 Reduced motion

`MotionConfig reducedMotion="user"` en `MotionProvider` hace que Motion desactive las animaciones de entrada/salida y aplique los cambios de forma instantánea. No hay comprobación manual en este componente, pero el resultado es correcto: el panel se abre y se cierra sin animación.

---

## 7. Rendimiento

| Técnica | Beneficio |
| --- | --- |
| Solo un panel montado | El DOM contiene una respuesta abierta como máximo |
| `AnimatePresence` | Gestiona el ciclo de vida sin estado extra |
| `height: auto` | Motion mide una vez por apertura, no en cada frame de scroll |
| `opacity` + `height` | Propiedades baratas para un panel pequeño |
| Sin `ScrollTrigger` | No hay trabajo ligado al scroll |
| Sin librerías de iconos | El `+` es texto |

**Consideración:** animar `height` provoca layout en cada frame de la animación (0.35 s). En un panel de texto pequeño es aceptable. Si el acordeón tuviera decenas de elementos abiertos a la vez o contenido pesado, sería mejor `grid-template-rows` o `scaleY` con compensación.

---

## 8. Recetas de modificación

### Añadir una pregunta

Añade un objeto a `FAQS`. El índice se gestiona solo; el primer elemento sigue abierto por defecto.

### Permitir varias abiertas

Cambia el estado a un array o `Set`:

```tsx
const [openIndexes, setOpenIndexes] = useState<number[]>([0]);
```

Y adapta el toggle y `isOpen`. `AnimatePresence` seguirá funcionando con cada panel.

### Empezar con todo cerrado

Cambia `useState<number | null>(0)` por `useState<number | null>(null)`. Con `AnimatePresence initial={false}` no habrá animación en el primer render.

### Cambiar la duración

Ajusta `duration` en el panel (`0.35`) y en el icono (`0.25`). Mantén el icono ligeramente más rápido para que no se sienta pesado.

### Cambiar la curva

Usa `EASE_SMOOTH` o define otra curva. Para un efecto más elástico, prueba un spring:

```tsx
transition={{ type: "spring", stiffness: 300, damping: 30 }}
```

Pero ojo: un spring en `height` puede producir un rebote visual extraño.

### Sustituir el `+` por un icono SVG

Cambia el contenido del `motion.span` por un `<svg>` y mantén la rotación. El resto del comportamiento no cambia.

### Mejorar la semántica

Envuelve la pregunta en `<h3>` y añade `aria-controls`/`role="region"` como se indica en la sección de accesibilidad.

---

## 9. Checklist de QA

- [ ] La primera pregunta aparece abierta al cargar, sin animación de entrada.
- [ ] Al abrir una pregunta, la anterior se cierra.
- [ ] Al pulsar la pregunta abierta, se cierra.
- [ ] La altura del panel se anima suavemente, sin saltos.
- [ ] El contenido no se ve fuera del panel durante la animación.
- [ ] El `+` rota a `×` y vuelve a `+`.
- [ ] El botón responde a Enter y Espacio.
- [ ] `aria-expanded` cambia correctamente.
- [ ] Con reduced motion, el panel se abre/cierra sin animación.
- [ ] En móvil, el texto de la respuesta no se solapa con el borde.
- [ ] Las preguntas largas no comprimen el icono.
- [ ] Al redimensionar con un panel abierto, la altura se adapta.
- [ ] No hay saltos de layout al abrir/cerrar.
- [ ] La consola no muestra warnings de `AnimatePresence`.

---

## 10. Limitaciones conocidas

- **Semántica incompleta:** las preguntas no son encabezados (`h3`).
- **Panel sin `role="region"` ni `aria-controls`:** el botón no está vinculado formalmente a su panel.
- **Una sola abierta:** no se pueden comparar dos respuestas a la vez.
- **Animación de `height`:** provoca layout; aceptable por el tamaño actual.
- **Sin búsqueda ni filtro:** cinco preguntas fijas.
- **Sin persistencia:** al recargar, vuelve a abrir la primera.
- **Sin enlace profundo:** no se puede compartir una URL que abra una pregunta concreta.
