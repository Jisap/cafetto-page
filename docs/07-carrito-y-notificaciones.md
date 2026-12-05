# 07 · Carrito y notificaciones

> Sistema global de pedido: estado en React Context, drawer lateral con gesto de cierre y pila de notificaciones con auto-descarte y drag.

---

## Ficha rápida

| Sistema | Archivo |
| --- | --- |
| Estado del carrito | `src/lib/cart-context.tsx` |
| Drawer | `src/components/ui/CartDrawer.tsx` |
| Notificaciones | `src/components/ui/ToastProvider.tsx` |
| Integración | `src/components/sections/CartaSection.tsx` |
| Montaje | `src/app/layout.tsx` |
| Dependencias | `motion/react`, React Context |
| Tipo | Client Components (`"use client"`) |

El carrito y los toasts no son una “sección” visual de la landing, pero sí un subsystema transversal con técnicas relevantes: contexto seguro, actualizaciones inmutables, animaciones de montaje/desmontaje, gestos y accesibilidad de notificaciones.

---

## 1. `CartProvider`: estado global

### 1.1 Tipos

```tsx
interface CartItem extends MenuItem {
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  addItem: (item: MenuItem) => void;
  removeItem: (id: string) => void;
  openCart: () => void;
  closeCart: () => void;
}
```

`CartItem` extiende `MenuItem` por composición. Así el carrito conserva todos los campos del producto (nombre, origen, notas, precio, categoría) y añade `quantity`.

### 1.2 Contexto inicializado en `null`

```tsx
const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
```

Inicializar en `null` permite detectar el error de “olvidé envolver con el provider”. Si se inicializara con un objeto por defecto (`{ items: [] }`), el fallo pasaría desapercibido y explotaría más tarde con un `undefined` difícil de rastrear.

### 1.3 Estado

```tsx
const [items, setItems] = useState<CartItem[]>([]);
const [isOpen, setIsOpen] = useState(false);
```

- `items`: líneas del pedido.
- `isOpen`: visibilidad del drawer.

El estado vive **solo en memoria**. Al recargar la página se pierde.

### 1.4 `addItem`

```tsx
const addItem = (item: MenuItem) => {
  setItems((prev) => {
    const existing = prev.find((i) => i.id === item.id);

    if (existing) {
      return prev.map((i) =>
        i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
      );
    }

    return [...prev, { ...item, quantity: 1 }];
  });

  setIsOpen(true);
};
```

| Decisión | Motivo |
| --- | --- |
| `setItems((prev) => ...)` | Evita race conditions con clics rápidos |
| `find` por `id` | Si el producto ya existe, no se duplica |
| `map` + spread | Actualización inmutable de la línea existente |
| `[...prev, { ...item, quantity: 1 }]` | Copia del producto + cantidad inicial |
| `setIsOpen(true)` | Feedback visual inmediato |

La forma funcional es importante: si se hiciera `setItems([...items, ...])` leyendo `items` del closure, dos clics en el mismo tick podrían perder una actualización.

### 1.5 `removeItem`

```tsx
const removeItem = (id: string) => {
  setItems((prev) => prev.filter((i) => i.id !== id));
};
```

Elimina la línea completa. No decrementa la cantidad.

### 1.6 API expuesta

```tsx
<CartContext.Provider
  value={{
    items,
    isOpen,
    addItem,
    removeItem,
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
  }}
>
```

El objeto `value` se recrea en cada render del provider. En esta app es aceptable porque el provider está en la raíz y los consumidores son pocos; si creciera, convendría memoizarlo con `useMemo` y estabilizar las funciones con `useCallback`.

---

## 2. `CartDrawer`: panel lateral con drag

### 2.1 Montaje condicional

```tsx
<AnimatePresence>
  {isOpen && (
    <>
      <motion.div key="cart-backdrop" ... />
      <motion.aside key="cart-panel" ... />
    </>
  )}
</AnimatePresence>
```

`AnimatePresence` permite que las animaciones de salida se ejecuten **antes** de que React elimine los nodos. Sin él, el drawer desaparecería de golpe al cerrar.

Las dos capas tienen `key` distintas para que Motion las trate como elementos independientes.

### 2.2 Backdrop

```tsx
<motion.div
  key="cart-backdrop"
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  exit={{ opacity: 0 }}
  onClick={closeCart}
  className="fixed inset-0 z-40 bg-espresso/50 backdrop-blur-sm"
  aria-hidden="true"
/>
```

- Fade de entrada y salida.
- Clic fuera cierra.
- `backdrop-blur-sm` difumina el fondo.
- `aria-hidden` porque es puramente visual.

### 2.3 Variantes del panel

```tsx
const DRAWER_VARIANTS: Variants = {
  hidden: { x: "100%" },
  visible: {
    x: "0%",
    transition: { type: "spring", stiffness: 320, damping: 36 },
  },
  exit: {
    x: "100%",
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
};
```

| Estado | `x` | Transición |
| --- | --- | --- |
| `hidden` | `100%` | Fuera de pantalla a la derecha |
| `visible` | `0%` | Spring de entrada |
| `exit` | `100%` | Salida con duración fija |

La entrada usa spring para sentirse física; la salida usa una duración fija para no alargar el cierre.

### 2.4 Panel

```tsx
<motion.aside
  role="dialog"
  aria-modal="true"
  aria-label="Carrito de pedido"
  variants={DRAWER_VARIANTS}
  initial="hidden"
  animate="visible"
  exit="exit"
  drag="x"
  dragConstraints={{ left: 0 }}
  dragElastic={{ left: 0, right: 0.2 }}
  onDragStart={(_, info) => { dragStartX.current = info.point.x; }}
  onDragEnd={(_, info) => {
    const draggedFarEnough = info.offset.x > 120;
    const flingFastEnough = info.velocity.x > 400;
    if (draggedFarEnough || flingFastEnough) closeCart();
  }}
  className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-espresso text-crema shadow-2xl"
>
```

| Propiedad | Función |
| --- | --- |
| `role="dialog"` | Semántica de diálogo |
| `aria-modal="true"` | Indica que es modal |
| `aria-label` | Nombre accesible |
| `drag="x"` | Arrastre horizontal |
| `dragConstraints={{ left: 0 }}` | Solo permite arrastrar hacia la derecha |
| `dragElastic` | Resistencia elástica; sin arrastre hacia la izquierda |
| `onDragEnd` | Cierra por distancia o velocidad |
| `w-full max-w-sm` | Ancho completo en móvil, limitado en desktop |

### 2.5 Umbrales de cierre

```tsx
const draggedFarEnough = info.offset.x > 120;
const flingFastEnough = info.velocity.x > 400;
if (draggedFarEnough || flingFastEnough) closeCart();
```

- **Distancia:** si se arrastra más de 120 px, se cierra al soltar.
- **Velocidad:** si el gesto supera 400 px/s, se cierra aunque no llegue a 120 px.
- La combinación permite cerrar con un gesto corto y rápido o con uno largo y lento.

`dragStartX` se guarda en `onDragStart` pero no se lee después: es código residual que se podría eliminar.

### 2.6 Cabecera y contador

```tsx
const totalQuantity = items.reduce((s, i) => s + i.quantity, 0);

<p className="mt-0.5 font-serif text-2xl italic">
  {items.length === 0
    ? "Vacío"
    : `${totalQuantity} producto${totalQuantity !== 1 ? "s" : ""}`}
</p>
```

El plural se calcula con una condición explícita. `items.length` sería el número de líneas, no de unidades; por eso se usa la suma de `quantity`.

### 2.7 Lista con stagger

```tsx
const LIST_VARIANTS: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.07, delayChildren: 0.15 },
  },
};

const ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0, x: 24 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
};
```

```tsx
<motion.ul variants={LIST_VARIANTS} initial="hidden" animate="visible">
  {items.map((item) => (
    <motion.li key={item.id} variants={ITEM_VARIANTS} ...>
```

- `staggerChildren: 0.07`: 70 ms entre filas.
- `delayChildren: 0.15`: espera a que el panel esté entrando.
- Cada fila entra desde la derecha (`x: 24`) con fade.

### 2.8 Filas y total

```tsx
const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

<span className="font-mono text-sm tabular-nums text-crema">
  {(item.price * item.quantity).toFixed(2)} €
</span>
```

- El total multiplica precio por cantidad.
- `toFixed(2)` fija dos decimales.
- `tabular-nums` evita que los precios “bailen” al actualizarse.

### 2.9 Estado vacío

```tsx
<div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
  <span className="font-serif text-5xl italic text-crema/20">∅</span>
  <p className="font-mono text-xs uppercase tracking-widest text-crema/40">
    Añade algo de la carta
  </p>
</div>
```

El símbolo `∅` y el mensaje invitan a volver a la carta. No hay botón de cierre en el estado vacío, pero el backdrop y el botón de la cabecera siguen disponibles.

### 2.10 Footer del drawer

```tsx
<div className="border-t border-crema/10 px-6 py-6">
  <div className="flex items-center justify-between">
    <span className="font-mono text-xs uppercase tracking-widest text-crema/60">Total</span>
    <span className="font-serif text-3xl tabular-nums">{total.toFixed(2)} €</span>
  </div>
  <button className="mt-4 w-full rounded-full bg-caramel py-4 ...">
    Confirmar pedido
  </button>
</div>
```

El botón “Confirmar pedido” es un placeholder visual: no tiene `onClick` ni flujo de checkout. Es una limitación funcional, no de animación.

---

## 3. `ToastProvider`: notificaciones apilables

### 3.1 Contexto

```tsx
interface ToastContextValue {
  notify: (title: string, subtitle?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
```

Mismo patrón que el carrito: `null` + error explícito.

### 3.2 Estado y `notify`

```tsx
const [toasts, setToasts] = useState<ToastItem[]>([]);

const dismiss = useCallback((id: string) => {
  setToasts((prev) => prev.filter((t) => t.id !== id));
}, []);

const notify = useCallback(
  (title: string, subtitle?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    setToasts((prev) => [
      ...prev.slice(-3),
      { id, title, subtitle },
    ]);

    setTimeout(() => dismiss(id), 3500);
  },
  [dismiss]
);
```

| Detalle | Motivo |
| --- | --- |
| `Date.now()` + random | ID único incluso con varios toasts en el mismo ms |
| `prev.slice(-3)` | Conserva como máximo las 3 últimas y añade la nueva → 4 visibles |
| `setTimeout(..., 3500)` | Auto-descarte |
| `useCallback` | Identidad estable de `dismiss` y `notify` |

### 3.3 Pila con `AnimatePresence mode="popLayout"`

```tsx
<AnimatePresence mode="popLayout">
  {toasts.map((toast) => (
    <motion.div
      key={toast.id}
      layout
      initial={{ opacity: 0, y: 24, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -80, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      ...
    />
  ))}
</AnimatePresence>
```

- `mode="popLayout"`: al eliminar un toast, los demás se reacomodan con `layout`.
- `layout`: Motion anima el cambio de posición de los toasts restantes.
- Entrada desde abajo (`y: 24`) con escala.
- Salida hacia la izquierda (`x: -80`).
- Spring `stiffness: 380`, `damping: 28`: entrada rápida y controlada.

### 3.4 Drag para descartar

```tsx
drag="x"
dragConstraints={{ left: -200, right: 0 }}
dragElastic={0.15}
onDragEnd={(_, info) => {
  if (info.offset.x < -70 || info.velocity.x < -300) {
    dismiss(toast.id);
  }
}}
```

| Umbral | Valor |
| --- | --- |
| Distancia | `offset.x < -70` |
| Velocidad | `velocity.x < -300` |
| Límite visual | `-200` a `0` |
| Elasticidad | `0.15` |

El toast se puede arrastrar hacia la izquierda; si se suelta con suficiente distancia o velocidad, se descarta. Si no, el spring lo devuelve a su sitio.

### 3.5 Contenedor y accesibilidad

```tsx
<div
  aria-live="polite"
  className="pointer-events-none fixed left-6 bottom-6 z-50 flex w-full max-w-xs flex-col gap-2.5"
>
```

| Detalle | Función |
| --- | --- |
| `aria-live="polite"` | Anuncia los toasts sin interrumpir |
| `pointer-events-none` | El contenedor no bloquea clics |
| `pointer-events-auto` en cada toast | El toast sí es interactivo |
| `left-6 bottom-6` | Esquina inferior izquierda |
| `max-w-xs` | Ancho legible |
| `z-50` | Por encima del contenido |

Cada toast incluye un botón de cierre con `aria-label="Descartar notificación"`, por lo que el descarte no depende solo del gesto.

### 3.6 Timers no limpiados

Los `setTimeout` no se almacenan ni se limpian en un `useEffect` de cleanup. Si el provider se desmontara antes de 3,5 s, el timer seguiría vivo y llamaría a `dismiss` sobre un componente desmontado. En React 18+ la actualización se ignora, pero es una fuga menor. La solución sería guardar los timers en una `ref` y limpiarlos al desmontar.

---

## 4. Integración con la Carta

En `CartaSection`:

```tsx
const { addItem } = useCart();
const { notify } = useToast();

// ...

onClick={() => {
  addItem(selectedItem);
  notify(`${selectedItem.name} añadido`, selectedItem.origin);
  setSelectedItem(null);
}}
```

Secuencia:

```
Click “Añadir al pedido”
        │
        ├── addItem(item)
        │      ├── actualiza items
        │      └── setIsOpen(true)  → abre el drawer
        │
        ├── notify(nombre, origen)
        │      └── añade toast + auto-dismiss 3.5s
        │
        └── setSelectedItem(null) → cierra el modal
```

El modal se cierra mientras el drawer se abre; el toast aparece abajo a la izquierda. Las tres animaciones conviven sin bloquearse.

---

## 5. Accesibilidad

| Aspecto | Carrito | Toasts |
| --- | --- | --- |
| Rol | `role="dialog"`, `aria-modal` | `aria-live="polite"` |
| Nombre | `aria-label="Carrito de pedido"` | Texto del toast |
| Cierre | Backdrop, botón, drag | Botón, drag, auto-dismiss |
| Teclado | Botones nativos | Botón de cierre |
| Escape | **No implementado** | — |
| Focus trap | **No implementado** | — |
| Restauración de foco | **No implementada** | — |
| Bloqueo de scroll | **No implementado** | — |
| Anuncio | — | `aria-live` |

### 5.1 Mejoras recomendadas

Para el drawer:

```tsx
// Cerrar con Escape
useEffect(() => {
  if (!isOpen) return;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") closeCart();
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}, [isOpen, closeCart]);
```

Además:

- Mover el foco al primer elemento del drawer al abrir.
- Atrapar el foco dentro del panel.
- Devolver el foco al botón que abrió el carrito.
- Bloquear el scroll del `body` mientras está abierto.
- Añadir `aria-label` a los botones “Quitar” (ya existe: `Eliminar ${item.name}`).

Para los toasts:

- Guardar y limpiar los timers.
- Pausar el auto-dismiss al hacer hover o foco (opcional).
- Añadir `role="status"` si se quiere reforzar el anuncio.

---

## 6. Rendimiento

| Técnica | Beneficio |
| --- | --- |
| Contexto en la raíz | Acceso sin prop drilling |
| Actualizaciones funcionales | Sin race conditions |
| `useCallback` en `dismiss`/`notify` | Identidades estables |
| `AnimatePresence` | Salidas limpias sin estado extra |
| `layout` en toasts | Reacomodo automático |
| `MotionValue` implícito en Motion | Sin re-renders por frame |
| Lista pequeña | El coste de re-render es bajo |
| `tabular-nums` | Sin saltos de ancho en precios |

**Coste:** cada cambio en el carrito re-renderiza a todos los consumidores del contexto (`CartDrawer`, `CartaSection`). Con esta escala es irrelevante. Si el carrito creciera, se podría dividir en contextos separados (estado y acciones) o usar un store externo.

---

## 7. Recetas de modificación

### Añadir decremento de cantidad

Añade al contexto:

```tsx
updateQuantity: (id: string, delta: number) => void;
```

Implementación:

```tsx
const updateQuantity = (id: string, delta: number) => {
  setItems((prev) =>
    prev
      .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
      .filter((i) => i.quantity > 0)
  );
};
```

Y añade botones `−` / `+` en cada fila del drawer.

### Persistir el carrito

Usa `localStorage` en un `useEffect` que escuche `items`, y un inicializador perezoso:

```tsx
const [items, setItems] = useState<CartItem[]>(() => {
  if (typeof window === "undefined") return [];
  return JSON.parse(localStorage.getItem("cafetto-cart") ?? "[]");
});

useEffect(() => {
  localStorage.setItem("cafetto-cart", JSON.stringify(items));
}, [items]);
```

Cuidado con la hidratación: el HTML del servidor no conoce el carrito guardado. Una opción es renderizar el contador solo tras montar.

### Cambiar el límite de toasts

Modifica `prev.slice(-3)`. Con `slice(-2)` se mantienen 3 visibles; con `slice(-4)`, 5.

### Cambiar la duración del toast

Modifica `setTimeout(() => dismiss(id), 3500)`. Si se cambia, conviene guardar el timer para limpiarlo.

### Cambiar los umbrales de drag

**Drawer:** `info.offset.x > 120` y `info.velocity.x > 400`.
**Toast:** `info.offset.x < -70` y `info.velocity.x < -300`.
Ajusta según la sensación deseada; valores más bajos cierran con gestos más leves.

### Enviar tamaño y tueste al carrito

`SpringSelector` acepta `onChange`. Guarda las selecciones en el estado del modal y pásalas a `addItem` (requiere ampliar `CartItem` con `size` y `roast`).

### Implementar “Confirmar pedido”

Añade un `onClick` que navegue a checkout, abra un formulario o muestre un toast de confirmación. Hoy es un botón sin acción.

---

## 8. Checklist de QA

- [ ] Añadir un producto lo inserta en el carrito y abre el drawer.
- [ ] Añadir el mismo producto incrementa `quantity` y no duplica la fila.
- [ ] El contador de la cabecera suma cantidades, no líneas.
- [ ] El total multiplica precio por cantidad y muestra dos decimales.
- [ ] “Quitar” elimina la línea completa.
- [ ] El drawer se cierra con el backdrop, el botón y el gesto.
- [ ] El gesto de cierre funciona por distancia y por velocidad.
- [ ] Las filas entran con stagger.
- [ ] El estado vacío se muestra correctamente.
- [ ] El toast aparece al añadir y se auto-descarta a los 3,5 s.
- [ ] El toast se puede cerrar con el botón y con drag.
- [ ] Los toasts se apilan y reacomodan al eliminar uno.
- [ ] El carrito se mantiene al cambiar de categoría en la Carta.
- [ ] El carrito se pierde al recargar (comportamiento actual).
- [ ] `aria-live` anuncia los toasts.
- [ ] El drawer tiene `role="dialog"` y `aria-modal`.
- [ ] No hay errores de contexto si se usa `useCart`/`useToast` fuera del provider (debe lanzar error claro).
- [ ] En móvil, el drawer ocupa el ancho completo.
- [ ] El scroll de la página no se bloquea al abrir el drawer (limitación actual).
- [ ] La consola no muestra warnings de `AnimatePresence` ni de keys.

---

## 9. Limitaciones conocidas

- **Sin persistencia:** el carrito se vacía al recargar.
- **Sin decremento:** solo se puede eliminar la línea completa.
- **Sin checkout:** “Confirmar pedido” no hace nada.
- **Sin tamaño/tueste en el pedido:** los selectores son visuales.
- **Sin cierre con Escape en el drawer.**
- **Sin focus trap ni restauración de foco** en drawer y modal.
- **Sin bloqueo de scroll del body** con overlays abiertos.
- **Timers de toast no limpiados** al desmontar.
- **`dragStartX` residual** en `CartDrawer`.
- **Contexto sin memoizar:** cada render del provider recrea el objeto `value`.
- **Un solo carrito:** no hay multi-sesión ni sincronización entre pestañas.
- **Sin validación de stock:** se puede añadir cualquier cantidad.
- **Sin animación de salida del último toast si el provider se desmonta.**
