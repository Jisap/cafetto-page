# CustomCursor

> Cursor personalizado y contextual: lee el texto de `label` desde el atributo HTML `data-cursor` de cualquier elemento interactivo de la página.

---

## ¿Cómo funciona?

Así funciona paso a paso en [`CustomCursor.tsx`](./CustomCursor.tsx):

### 1. Delegación de eventos en `document`

`CustomCursor` escucha `mouseover` y `mouseout` a nivel global. No se registran listeners en cada elemento: un solo listener atiende a toda la página.

### 2. Búsqueda hacia arriba con `.closest()`

Cuando pasas el ratón por encima de cualquier elemento (incluso un `<h3>` o un `<p>` dentro de una tarjeta), se ejecuta:

```ts
const target = (e.target as HTMLElement | null)?.closest("[data-cursor]");
```

`.closest("[data-cursor]")` sube por el árbol DOM buscando el primer ancestro que tenga ese atributo.

### 3. Lectura del texto

Si lo encuentra, hace:

```ts
setLabel(target.getAttribute("data-cursor"));
```

Por eso en ese momento el cursor **crece a `h-20 w-20`**, cambia a **`bg-caramel`** y muestra ese texto dentro.

Al salir (`mouseout`), hace `setLabel(null)` y vuelve al punto pequeño.

---

## Uso

Basta con añadir el atributo `data-cursor` a cualquier elemento:

```tsx
<article data-cursor="Ver">
  <h3>Café de origen</h3>
  <p>Notas de chocolate y naranja</p>
</article>
```

---

## Dónde se está usando ahora mismo

| Archivo | Valor de `data-cursor` | Dónde se aplica |
| --- | --- | --- |
| `OrigenesSection.tsx` | `"Explorar"` | Cada tarjeta de país |
| `CartaSection.tsx` | `"Ver"` | Cada producto de la carta |

---

## Notas rápidas

- `pointer-events-none`: el cursor nunca intercepta clics.
- El movimiento X/Y lo maneja **GSAP `quickTo`** (sin re-renders de React).
- Se desactiva automáticamente en pantallas táctiles (`pointer: coarse`) y con `prefers-reduced-motion`.
