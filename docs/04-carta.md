# 04 · Carta

> Sección de menú interactivo: tabs con indicador compartido, grid animado entre categorías, tarjetas con tilt 3D, modal con shared element transition, selectores con física spring y una imagen WebGL con distorsión líquida.

---

## Ficha rápida

| Elemento | Valor |
| --- | --- |
| Componente | `src/components/sections/CartaSection.tsx` |
| Datos | `src/lib/menu-data.ts` |
| Tilt | `src/components/animations/TiltCard.tsx` |
| Selectores | `src/components/ui/SpringSelector.tsx` |
| Reveal de imagen | `src/components/animations/ImageReveal.tsx` |
| Imagen líquida | `src/components/three/LiquidImage.tsx` |
| Estado global | `CartProvider`, `ToastProvider` |
| Dependencias | `motion/react`, `next/dynamic`, `@react-three/fiber`, `@react-three/drei`, `three` |
| Ancla | `#carta` |
| Tipo | Client Component (`"use client"`) |

La Carta es la sección más interactiva de la landing. Reúne técnicas de tres familias:

1. **Layout animations de Motion:** `layoutId`, FLIP, `AnimatePresence`.
2. **Animaciones basadas en valores:** `MotionValue`, `useSpring`, `useTransform`.
3. **WebGL:** shader de distorsión UV con aberración cromática.

---

## 1. Modelo de datos

### 1.1 Tipos

```ts
export type MenuCategory = "espresso" | "filtro" | "cold" | "pasteleria";

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  origin: string;
  notes: string[];
  price: number;
  description: string;
}
```

### 1.2 Categorías

```ts
export const MENU_CATEGORIES = [
  { id: "espresso", label: "Espresso Bar" },
  { id: "filtro", label: "Filtro / V60" },
  { id: "cold", label: "Cold Brew" },
  { id: "pasteleria", label: "Pastelería" },
];
```

### 1.3 Distribución actual

| Categoría | Items |
| --- | --- |
| `espresso` | 3 (Flat White Etiopía, Espresso Tónica, Cortado Huila) |
| `filtro` | 2 (V60 Geisha, Chemex Antigua) |
| `cold` | 2 (Cold Brew 18h, Nitro Cold Brew) |
| `pasteleria` | 2 (Croissant de Cardamomo, Cheesecake de Café) |
| **Total** | **9** |

Los datos están separados de la UI. La sección solo consume `MENU_CATEGORIES` y `MENU_ITEMS`; añadir un producto no requiere tocar el componente, salvo que se quiera un layout específico.

---

## 2. Estado del componente

```tsx
const [activeCategory, setActiveCategory] = useState<MenuCategory>("espresso");
const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

const { addItem } = useCart();
const { notify } = useToast();

const filteredItems = MENU_ITEMS.filter(
  (item) => item.category === activeCategory
);
```

| Estado | Tipo | Función |
| --- | --- | --- |
| `activeCategory` | `MenuCategory` | Categoría visible en el grid |
| `selectedItem` | `MenuItem \| null` | Producto abierto en el modal; `null` = cerrado |

El filtrado es síncrono y barato: 9 items. No hay memoización porque `Array.filter` sobre 9 elementos es irrelevante frente al coste de `useMemo`.

---

## 3. Tabs con `layoutId` (FLIP)

### 3.1 Estructura

```tsx
<div role="tablist" aria-label="Categorías de la carta" className="...">
  {MENU_CATEGORIES.map((category) => {
    const isActive = activeCategory === category.id;
    return (
      <button
        key={category.id}
        role="tab"
        aria-selected={isActive}
        onClick={() => setActiveCategory(category.id)}
        className={`relative ... ${isActive ? "text-espresso" : "text-crema/70"}`}
      >
        {isActive && (
          <motion.span
            layoutId="carta-active-tab"
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="absolute inset-0 rounded-full bg-crema"
          />
        )}
        <span className="relative z-10">{category.label}</span>
      </button>
    );
  })}
</div>
```

### 3.2 Qué es FLIP

FLIP significa **First, Last, Invert, Play**:

1. **First:** Motion mide la posición/tamaño del indicador antes del cambio.
2. **Last:** React cambia el estado y el indicador se monta en el nuevo tab.
3. **Invert:** Motion calcula la diferencia y aplica un transform inverso para que visualmente siga en el sitio anterior.
4. **Play:** Anima ese transform hasta 0, con lo que el indicador “viaja” al nuevo tab.

El `layoutId` es la clave: le dice a Motion que el indicador del tab A y el del tab B son **el mismo elemento lógico**, aunque React los monte y desmonte.

### 3.3 Por qué `layoutId` y no un `left` calculado

- No hay que medir offsets ni anchos.
- Funciona con tabs de distinto ancho.
- La animación respeta el layout real, incluidos cambios de fuente o responsive.
- El spring se aplica a la interpolación de posición y tamaño.

### 3.4 Configuración del spring

```tsx
transition={{ type: "spring", stiffness: 380, damping: 32 }}
```

| Parámetro | Valor | Efecto |
| --- | --- | --- |
| `stiffness` | 380 | Respuesta rápida |
| `damping` | 32 | Sin rebote excesivo |

Un `stiffness` alto con `damping` alto da un movimiento ágil pero controlado, adecuado para un indicador de navegación.

### 3.5 Responsive

```tsx
className="grid w-full grid-cols-2 gap-1.5 rounded-2xl ... md:flex md:w-auto md:flex-nowrap md:rounded-full"
```

- **Móvil:** grid de 2 columnas para que cuatro tabs largos no desborden.
- **Desktop:** fila única con forma de píldora.

El `layoutId` sigue funcionando en ambos layouts porque Motion mide la posición real.

### 3.6 Accesibilidad de los tabs

| Atributo | Implementación |
| --- | --- |
| `role="tablist"` | Contenedor |
| `role="tab"` | Cada botón |
| `aria-selected` | Estado activo |
| `button` | Activación con teclado nativa |

**Pendiente:** navegación con flechas entre tabs (`ArrowLeft`/`ArrowRight`), `tabIndex` roving y `role="tabpanel"` con `aria-labelledby` en el grid. Hoy los tabs son accesibles como botones, pero no cumplen al 100 % el patrón ARIA de tabs.

---

## 4. Grid animado entre categorías

### 4.1 `AnimatePresence mode="wait"`

```tsx
<AnimatePresence mode="wait">
  <motion.div
    key={activeCategory}
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
  >
    {filteredItems.map((item) => (
      <TiltCard key={item.id}>
        <motion.article layoutId={`card-${item.id}`} ...>
          ...
        </motion.article>
      </TiltCard>
    ))}
  </motion.div>
</AnimatePresence>
```

### 4.2 Por qué `key={activeCategory}`

React reutiliza el mismo `<motion.div>` si la key no cambia. Al usar la categoría como key:

- React desmonta el grid anterior y monta uno nuevo.
- `AnimatePresence` detecta la salida y ejecuta `exit`.
- `mode="wait"` espera a que termine la salida antes de iniciar la entrada.

Sin `key`, el grid se actualizaría en el sitio y no habría transición de salida.

### 4.3 Timing

- `0.28 s` es rápido: el usuario está navegando activamente y no quiere esperar.
- `y: 14 → 0` en entrada y `0 → -10` en salida da una sensación direccional coherente.
- La curva `[0.22, 1, 0.36, 1]` (ease-out suave) evita un final brusco.

### 4.4 Agrupación por `TiltCard`

Cada producto se envuelve en `TiltCard`, que añade perspectiva 3D y seguimiento del ratón. El `key` del producto vive en el `TiltCard`; el `layoutId` vive en el `motion.article` interior. Esa separación permite que el tilt y el shared element transition convivan.

---

## 5. `TiltCard`: inclinación 3D sin re-renders

### 5.1 Pipeline

```
mousemove
   ↓
normalización a [-0.5, 0.5]
   ↓
useMotionValue (fuera de React)
   ↓
useSpring (física)
   ↓
useTransform (grados)
   ↓
motion.div (transform en el DOM)
```

### 5.2 MotionValues

```tsx
const mouseX = useMotionValue(0);
const mouseY = useMotionValue(0);

const springX = useSpring(mouseX, { stiffness: 260, damping: 24 });
const springY = useSpring(mouseY, { stiffness: 260, damping: 24 });

const rotateX = useTransform(springY, [-0.5, 0.5], [maxTilt, -maxTilt]);
const rotateY = useTransform(springX, [-0.5, 0.5], [-maxTilt, maxTilt]);
```

- `useMotionValue` no dispara renders.
- `useSpring` añade inercia y rebote.
- `useTransform` mapea el dominio normalizado al rango de grados.
- `maxTilt = 8` por defecto: sutil; valores > 15° se ven exagerados.

### 5.3 Ejes invertidos

- `rotateX` usa `springY` (movimiento vertical).
- `rotateY` usa `springX` (movimiento horizontal).
- Los rangos están invertidos para que la tarjeta siga la dirección natural del cursor, como si se empujara.

### 5.4 Normalización

```tsx
const { left, top, width, height } = el.getBoundingClientRect();

const xPct = (e.clientX - left) / width - 0.5;
const yPct = (e.clientY - top) / height - 0.5;

mouseX.set(xPct);
mouseY.set(yPct);
```

| Posición | `xPct` |
| --- | --- |
| Borde izquierdo | `-0.5` |
| Centro | `0` |
| Borde derecho | `0.5` |

### 5.5 Perspectiva

```tsx
<div style={{ perspective: 1000 }} className={className}>
  <motion.div
    style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
    className="h-full will-change-transform"
  >
    {children}
  </motion.div>
</div>
```

- Sin `perspective`, `rotateX`/`rotateY` solo “aplastan” el elemento.
- `1000` es un equilibrio estándar: valores bajos exageran el 3D, valores altos lo aplanan.
- `preserve-3d` permite que los hijos participen del espacio 3D.

### 5.6 Desactivación

```tsx
useEffect(() => {
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (isTouch || reduced) setDisabled(true);
}, []);
```

En táctil no hay hover; en reduced motion se elimina la inclinación. El handler comprueba `disabled` antes de actualizar.

---

## 6. Modal de producto

### 6.1 Apertura y cierre

```tsx
<motion.article
  layoutId={`card-${item.id}`}
  onClick={() => setSelectedItem(item)}
  data-cursor="Ver"
  ...
/>
```

El modal se monta solo si `selectedItem` no es `null`.

Cierre por tres vías:

1. **Botón “Cerrar · Esc”**.
2. **Clic en el overlay** (`onClick` en el `motion.div` exterior).
3. **Tecla Escape**:

```tsx
useEffect(() => {
  if (!selectedItem) return;

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") setSelectedItem(null);
  };

  window.addEventListener("keydown", handleKeyDown);
  return () => window.removeEventListener("keydown", handleKeyDown);
}, [selectedItem]);
```

El listener se registra solo mientras el modal está abierto y se limpia al cerrar o desmontar.

### 6.2 Shared element transition

La tarjeta y el modal comparten el mismo `layoutId`:

```tsx
// Tarjeta
<motion.article layoutId={`card-${item.id}`} ... />

// Modal
<motion.div layoutId={`card-${selectedItem.id}`} ... />
```

Al abrir:

1. La tarjeta se desmonta (o cambia de contexto).
2. El modal se monta con el mismo `layoutId`.
3. Motion mide ambas geometrías y anima posición, tamaño y `border-radius` entre ellas.

El resultado es que la tarjeta parece expandirse hasta ocupar el modal, en lugar de aparecer un panel desconectado.

### 6.3 Overlay

```tsx
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  exit={{ opacity: 0 }}
  onClick={() => setSelectedItem(null)}
  className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/80 p-6 backdrop-blur-sm"
>
  <motion.div
    layoutId={`card-${selectedItem.id}`}
    onClick={(e) => e.stopPropagation()}
    className="w-full max-w-lg rounded-3xl border border-crema/15 bg-roast p-8 text-crema shadow-2xl"
  >
```

- El overlay hace fade y aplica `backdrop-blur-sm`.
- El contenido detiene la propagación para que un clic dentro no cierre el modal.
- El modal tiene `max-w-lg` y `rounded-3xl`; el `layoutId` interpola el radio desde el de la tarjeta.

### 6.4 Contenido del modal

| Zona | Contenido |
| --- | --- |
| Cabecera | Origen + botón cerrar |
| Título | Nombre del producto |
| Descripción | Texto completo |
| Notas | Chips |
| Configuración | `SpringSelector` de tamaño y tueste (solo bebidas) |
| Footer | Precio + “Añadir al pedido” |

La condición para mostrar los selectores:

```tsx
{selectedItem.category !== "pasteleria" && (
  <div className="mt-6 space-y-4">
    <SpringSelector label="Tamaño" layoutId="modal-tamano-pill" ... />
    <SpringSelector label="Tueste" layoutId="modal-tueste-pill" ... />
  </div>
)}
```

La pastelería no tiene tamaño ni tueste, así que se omite.

### 6.5 Añadir al carrito

```tsx
onClick={() => {
  addItem(selectedItem);
  notify(`${selectedItem.name} añadido`, selectedItem.origin);
  setSelectedItem(null);
}}
```

Tres efectos en una acción:

1. `addItem` actualiza el carrito y abre el drawer.
2. `notify` muestra un toast con nombre y origen.
3. `setSelectedItem(null)` cierra el modal.

### 6.6 Accesibilidad del modal

| Aspecto | Estado |
| --- | --- |
| Cierre con Escape | Sí |
| Clic en backdrop | Sí |
| Botón de cierre | Sí, con texto visible |
| Rol de diálogo | **No implementado** (`role="dialog"`, `aria-modal`) |
| Focus trap | **No implementado** |
| Restauración de foco | **No implementada** |
| Bloqueo de scroll del body | **No implementado** |

Es funcional, pero para cumplir WCAG de forma estricta conviene añadir `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, mover el foco al modal al abrir, atraparlo y devolverlo al botón que abrió.

---

## 7. `SpringSelector`: micro-interacciones con física

### 7.1 Tres técnicas

1. **`layoutId` en el indicador activo:** el fondo de la opción seleccionada se mueve con spring (FLIP).
2. **`whileTap`:** `scale: 0.93` al presionar, feedback inmediato.
3. **Variantes con stagger:** los botones aparecen en cascada al montar.

### 7.2 Variantes

```tsx
const CONTAINER_VARIANTS: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};

const BUTTON_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};
```

```tsx
<motion.div variants={CONTAINER_VARIANTS} initial="hidden" animate="visible">
  {options.map((option) => (
    <motion.button variants={BUTTON_VARIANTS} whileTap={{ scale: 0.93 }} ...>
```

El contenedor orquesta; los hijos heredan la animación con un retraso de `0.07 s` entre ellos.

### 7.3 Indicador compartido

```tsx
{isSelected && (
  <motion.span
    layoutId={layoutId}
    transition={{ type: "spring", stiffness: 400, damping: 30 }}
    className="absolute inset-0 rounded-xl bg-crema"
  />
)}
```

Cada selector recibe un `layoutId` distinto desde la Carta:

```tsx
<SpringSelector layoutId="modal-tamano-pill" ... />
<SpringSelector layoutId="modal-tueste-pill" ... />
```

Sin IDs distintos, los dos indicadores se considerarían el mismo elemento y “saltarían” entre selectores.

### 7.4 Opciones

```tsx
export const TAMANO_OPTIONS = [
  { id: "solo", label: "Solo", sublabel: "25ml" },
  { id: "doppio", label: "Doppio", sublabel: "50ml" },
  { id: "lungo", label: "Lungo", sublabel: "80ml" },
];

export const TUESTE_OPTIONS = [
  { id: "light", label: "Claro", sublabel: "floral" },
  { id: "medium", label: "Medio", sublabel: "equilibrado" },
  { id: "dark", label: "Oscuro", sublabel: "intenso" },
];
```

`SpringSelector` es un componente controlado internamente: guarda `selected` en estado y notifica cambios con `onChange`. En la Carta actual no se pasa `onChange`, por lo que la selección es solo visual; no se envía al carrito.

---

## 8. `ImageReveal` + `LiquidImage`

Al final de la sección hay una imagen editorial:

```tsx
<ImageReveal className="mt-16 aspect-[21/9] w-full rounded-2xl">
  <LiquidImage
    src="/56c75670-5516-48e6-bd45-afb174683adb.png"
    alt="Extracción de café de especialidad en Cafetto"
  />
</ImageReveal>
```

Se combinan dos efectos:

1. **`ImageReveal`:** cortina con `clip-path` + zoom-out al entrar en viewport.
2. **`LiquidImage`:** distorsión UV y aberración cromática al pasar el ratón.

### 8.1 `ImageReveal`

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
    "<"
  );
```

- La máscara se abre en 1.1 s.
- El zoom-out dura 1.3 s y empieza a la vez (`"<"`), terminando después.
- `once: true`: no se repite al volver a pasar.
- `overflow-hidden` en el contenedor es un fallback de seguridad.

### 8.2 `LiquidImage`: arquitectura

```tsx
const LiquidImage = dynamic(
  () => import("@/components/three/LiquidImage").then((m) => m.LiquidImage),
  {
    ssr: false,
    loading: () => (
      <img src="/56c75670-5516-48e6-bd45-afb174683adb.png" alt="..." className="h-full w-full object-cover" />
    ),
  }
);
```

- El shader se carga en cliente.
- Mientras carga, se muestra la imagen estática.
- El contenedor DOM captura los eventos de ratón.

### 8.3 Vertex y fragment shader

El vertex es pass-through:

```glsl
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

Toda la distorsión ocurre por píxel en el fragment:

```glsl
float dist = distance(uv, uMouse);
float ripple = sin(dist * 18.0 - uTime * 4.5) * exp(-dist * 4.5);
vec2 offset = normalize(uv - uMouse + 0.0001) * ripple * 0.035 * uHover;

float r = texture2D(uTexture, uv + offset * 1.15).r;
float g = texture2D(uTexture, uv + offset).g;
float b = texture2D(uTexture, uv + offset * 0.85).b;

gl_FragColor = vec4(r, g, b, 1.0);
```

| Parte | Efecto |
| --- | --- |
| `distance(uv, uMouse)` | Distancia de cada píxel al cursor |
| `sin(dist * 18.0 - uTime * 4.5)` | Anillos de onda que se mueven |
| `exp(-dist * 4.5)` | La onda se desvanece al alejarse |
| `normalize(...)` | Dirección del desplazamiento |
| `* 0.035` | Intensidad base |
| `* uHover` | El efecto solo aparece en hover |
| `* 1.15`, `* 1.0`, `* 0.85` | Aberración cromática por canal |

### 8.4 Uniforms y suavizado

```tsx
useFrame((state, delta) => {
  material.uniforms.uTime.value = state.clock.elapsedTime;

  material.uniforms.uHover.value = THREE.MathUtils.lerp(
    material.uniforms.uHover.value,
    hoveredRef.current ? 1 : 0,
    Math.min(1, delta * 6)
  );

  (material.uniforms.uMouse.value as THREE.Vector2).lerp(
    mouseRef.current,
    Math.min(1, delta * 8)
  );
});
```

- `uTime` anima la onda.
- `uHover` se interpola entre 0 y 1: el efecto aparece y desaparece suavemente.
- `uMouse` se interpola con un pequeño retraso orgánico.

### 8.5 Refs en lugar de estado

```tsx
const hoveredRef = useRef(false);
const mouseRef = useRef(new THREE.Vector2(0.5, 0.5));
```

`mousemove` se dispara cientos de veces por segundo. Con `useState` habría un re-render por movimiento y el rendimiento caería. Con `useRef`, el loop de Three.js lee los valores directamente.

### 8.6 Conversión de coordenadas

```tsx
mouseRef.current.set(
  (e.clientX - rect.left) / rect.width,
  1 - (e.clientY - rect.top) / rect.height
);
```

- X se normaliza a `[0, 1]` directamente.
- Y se invierte (`1 - ...`) porque el DOM crece hacia abajo y las UV de WebGL hacia arriba.

### 8.7 Escalado responsive

```tsx
<mesh scale={[viewport.width, viewport.height, 1]} material={material}>
  <planeGeometry args={[1, 1, 1, 1]} />
</mesh>
```

`viewport` viene de `useThree`. El plano se escala al tamaño del canvas, por lo que es responsive sin CSS complejo. Un solo segmento es suficiente porque el vertex no deforma la geometría.

### 8.8 Fallback y cleanup

- `prefers-reduced-motion`: devuelve una `<img>` estática.
- `material.dispose()` en cleanup.
- `dpr={[1, 2]}` para limitar la resolución.
- `gl={{ antialias: true }}`.
- **Nota:** la textura la gestiona `useTexture`; si se cambiara el `src` en caliente, habría que revisar la liberación de la textura anterior.

---

## 9. Accesibilidad de la sección

| Aspecto | Implementación |
| --- | --- |
| Tabs | `role="tablist"`, `role="tab"`, `aria-selected` |
| Grid | Sin `role="tabpanel"` (pendiente) |
| Modal | Cierre con Escape, backdrop y botón |
| Modal | Sin `role="dialog"`/focus trap (pendiente) |
| Imagen | `role="img"` + `aria-label` en `LiquidImage` |
| Imagen fallback | `<img alt="...">` |
| Reduced motion | Tilt desactivado; `LiquidImage` cae a `<img>`; `ImageReveal` no anima |
| Texto | Todo el contenido está en el DOM |
| Cursor | `data-cursor="Ver"` es decorativo, no semántico |

---

## 10. Rendimiento

| Técnica | Beneficio |
| --- | --- |
| `layoutId` / FLIP | Motion calcula transforms, sin medir a mano |
| `MotionValue`/`useSpring` | Tilt sin re-renders |
| `useRef` para WebGL | Cero re-renders por `mousemove` |
| `useMemo` para material | No se recrea por render |
| `dynamic(..., { ssr: false })` | Three.js fuera del bundle inicial |
| `dpr={[1, 2]}` | Menos píxeles en Retina |
| Plano 1×1 | 2 triángulos para el shader |
| `AnimatePresence mode="wait"` | Evita solapamiento de grids |
| Filtrado sobre 9 items | Sin memoización innecesaria |
| `once: true` en ImageReveal | La animación no se recalcula al volver |

El punto más costoso es el canvas de `LiquidImage`, pero está acotado: un plano, un material y un shader simple. Al ser una sola instancia en la página, el impacto es bajo.

---

## 11. Recetas de modificación

### Añadir una categoría

1. Añade el id a `MenuCategory`.
2. Añade la entrada a `MENU_CATEGORIES`.
3. Añade items con ese `category`.
4. El grid y los tabs se actualizan solos, incluido el `layoutId`.

### Añadir un producto

Añade un objeto a `MENU_ITEMS` con un `id` único. Aparecerá en la categoría correspondiente y tendrá su propio `layoutId` de tarjeta/modal (`card-${id}`).

### Cambiar el número de columnas del grid

Modifica `md:grid-cols-2 lg:grid-cols-3`. Con más columnas, revisa el ancho de las tarjetas y la legibilidad.

### Cambiar el spring de los tabs

Ajusta `stiffness` y `damping` en el `transition` del indicador. Valores más bajos de `damping` producen rebote.

### Desactivar el tilt

Sustituye `<TiltCard>` por un `<div>` o elimina el efecto en `TiltCard`. El resto de la tarjeta sigue funcionando.

### Cambiar el modal

El ancho máximo está en `max-w-lg`. El `layoutId` debe permanecer igual en tarjeta y modal; si se cambia el formato de `id`, hay que actualizar ambos.

### Cambiar la imagen líquida

Sustituye el `src` en `CartaSection` y en el `loading` fallback. Mantén la misma imagen en ambos para evitar un cambio visual durante la carga.

### Ajustar la intensidad del ripple

En el fragment shader, modifica `0.035` (intensidad), `18.0` (frecuencia de los anillos) y `4.5` (decaimiento). Valores más altos de decaimiento concentran el efecto cerca del cursor.

### Ajustar la aberración cromática

Modifica los multiplicadores `1.15`, `1.0` y `0.85`. Cuanto más separados, más visible la separación de canales.

---

## 12. Checklist de QA

- [ ] Los cuatro tabs cambian el grid correctamente.
- [ ] El indicador de tab se mueve con spring y sin saltos.
- [ ] Al cambiar de categoría, el grid anterior sale antes de que entre el nuevo.
- [ ] No hay saltos de layout al filtrar.
- [ ] Cada tarjeta se inclina con el ratón y vuelve al centro al salir.
- [ ] El tilt no se activa en táctil ni con reduced motion.
- [ ] Al hacer clic en una tarjeta, el modal se abre con shared element transition.
- [ ] Escape, backdrop y botón cierran el modal.
- [ ] Un clic dentro del modal no lo cierra.
- [ ] El modal muestra tamaño y tueste solo en bebidas, no en pastelería.
- [ ] “Añadir al pedido” actualiza el carrito, muestra toast y cierra el modal.
- [ ] Los selectores mueven su indicador con spring y no interfieren entre sí.
- [ ] La imagen se revela al entrar en viewport y no se repite.
- [ ] El efecto líquido aparece y desaparece suavemente al hacer hover.
- [ ] Con reduced motion, la imagen se muestra estática.
- [ ] En móvil, los tabs no desbordan y el grid se apila correctamente.
- [ ] El modal es usable con teclado (aunque falta focus trap).
- [ ] No hay warnings de hidratación por `dynamic` o `layoutId`.
- [ ] Al cambiar de categoría repetidamente, no se acumulan animaciones ni nodos.

---

## 13. Limitaciones conocidas

- **Tabs incompletos según ARIA:** faltan navegación con flechas, `tabIndex` roving, `role="tabpanel"` y `aria-controls`.
- **Modal sin focus trap:** el foco puede escapar al fondo; no se restaura al cerrar.
- **Sin bloqueo de scroll:** el body sigue scrolleando con el modal abierto.
- **Selectores no persistidos:** el tamaño y el tueste no se envían al carrito; son solo visuales.
- **`layoutId` y listas largas:** si se muestran muchos productos a la vez, las transiciones de layout pueden volverse costosas; el grid actual es de 2–3 items por categoría.
- **Textura de `LiquidImage`:** no se libera explícitamente si cambia el `src`.
- **Canvas antes de reduced motion:** igual que en el Hero, el componente decide tras el montaje; puede haber un frame con canvas.
- **Imagen con `<img>` en el fallback:** no usa `next/image`; no hay optimización automática de formatos ni `srcset`.
- **Dependencia de `layoutId` único:** si se renderizan dos cartas en la misma página con los mismos ids, las transiciones colisionarían.
