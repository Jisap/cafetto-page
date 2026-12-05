# 01 · Hero

> Sección de apertura: parallax multicapa, revelado tipográfico, botón magnético y una escena WebGL completa renderizada con React Three Fiber.

---

## Ficha rápida

| Elemento | Valor |
| --- | --- |
| Componente | `src/components/sections/HeroSection.tsx` |
| Escena 3D | `src/components/three/HeroCanvas.tsx` |
| Piezas 3D | `CoffeeBean.tsx`, `SteamShader.tsx`, `WarmHalo.tsx`, `AromaParticles.tsx` |
| Animación de texto | `src/components/animations/TextReveal.tsx` |
| Botón | `src/components/ui/MagneticButton.tsx` |
| Motor de scroll | `SmoothScrollProvider` (Lenis + GSAP ticker) |
| Dependencias | `gsap`, `ScrollTrigger`, `@react-three/fiber`, `@react-three/drei`, `three`, `next/dynamic` |
| Tipo | Client Component (`"use client"`) |

El Hero es la sección con más capas técnicas de la landing. Combina tres sistemas independientes que deben convivir sin bloquearse entre sí:

1. **Scroll parallax** con GSAP y `ScrollTrigger`.
2. **Animación tipográfica** con `TextReveal` y tiempos coordinados con el preloader.
3. **Escena 3D** con su propio loop de render (`useFrame`) y shaders GLSL.

---

## 1. Composición visual y orden de capas

El DOM del Hero se organiza en capas superpuestas:

| Capa | Elemento | Posicionamiento | Función |
| --- | --- | --- | --- |
| Fondo de grano | `grainRef` | `absolute inset-0 -z-10` | Textura SVG con parallax lento |
| Escena 3D | `<HeroCanvas />` | `absolute inset-0 z-0` | Grano, vapor, halo y partículas |
| Número editorial | `numberRef` | `absolute` | `01` gigante con parallax medio |
| Metadatos superiores | texto mono | flujo normal | “Tostadero de Especialidad · Madrid” |
| Contenido principal | `contentRef` | flujo normal | `h1`, párrafo y CTA |
| Barra inferior | texto mono | flujo normal | “Scroll para explorar · 01 / Intro” |

La sección usa:

```tsx
<section className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden px-6 py-16 md:px-12 md:py-24">
```

- `min-h-[calc(100vh-4rem)]`: ocupa la pantalla menos los `4rem` de la navbar fija.
- `flex flex-col justify-between`: distribuye metadatos arriba, contenido al centro y barra inferior abajo.
- `overflow-hidden`: evita que el parallax o el canvas generen scroll horizontal.
- **No se pina**: el Hero se desplaza normalmente mientras sus capas internas se mueven a distintas velocidades.

> El canvas tiene `pointer-events-none`, por lo que no intercepta clics ni selección de texto aunque cubra la sección.

---

## 2. Parallax multicapa con GSAP ScrollTrigger

### 2.1 Inicialización segura

```tsx
const sectionRef = useRef<HTMLElement>(null);
const grainRef = useRef<HTMLDivElement>(null);
const numberRef = useRef<HTMLDivElement>(null);
const contentRef = useRef<HTMLDivElement>(null);

useIsomorphicLayoutEffect(() => {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  if (prefersReducedMotion) return;

  const ctx = gsap.context(() => {
    // animaciones...
  }, sectionRef);

  return () => ctx.revert();
}, []);
```

Tres decisiones importantes:

1. **`useIsomorphicLayoutEffect`** mide el DOM después de montarlo pero antes de que el navegador pinte. Evita que el usuario vea un frame con las capas en posición incorrecta.
2. **Salida temprana con `prefers-reduced-motion`**: no se registra ningún `ScrollTrigger`. Las capas quedan en su posición natural.
3. **`gsap.context(..., sectionRef)`**: todas las animaciones y selectores quedan limitados a la sección. `ctx.revert()` revierte transforms, opacidades y triggers en el cleanup.

### 2.2 Las tres animaciones

| Capa | Propiedades | `start` | `end` | `scrub` | Efecto |
| --- | --- | --- | --- | --- | --- |
| Grano | `yPercent: -20` | `top top` | `bottom top` | `1.5` | Sube más lento que el scroll |
| Número `01` | `yPercent: -40`, `opacity: 0` | `top top` | `60% top` | `1` | Sube más rápido y se desvanece |
| Contenido | `yPercent: -15`, `opacity: 0` | `40% top` | `80% top` | `0.8` | Se desvanece al salir de pantalla |

Código real:

```tsx
// Capa 1: grano
gsap.to(grainRef.current, {
  yPercent: -20,
  ease: "none",
  scrollTrigger: {
    trigger: sectionRef.current,
    start: "top top",
    end: "bottom top",
    scrub: 1.5,
  },
});

// Capa 2: número editorial
gsap.to(numberRef.current, {
  yPercent: -40,
  opacity: 0,
  ease: "none",
  scrollTrigger: {
    trigger: sectionRef.current,
    start: "top top",
    end: "60% top",
    scrub: 1,
  },
});

// Capa 3: contenido
gsap.to(contentRef.current, {
  opacity: 0,
  yPercent: -15,
  ease: "none",
  scrollTrigger: {
    trigger: sectionRef.current,
    start: "40% top",
    end: "80% top",
    scrub: 0.8,
  },
});
```

### 2.3 Cómo interpretar `start` y `end`

La sintaxis de ScrollTrigger es `"posiciónDelTrigger posiciónDelViewport"`.

- `start: "top top"`: cuando el borde superior de la sección toca el borde superior del viewport.
- `end: "bottom top"`: cuando el borde inferior de la sección toca el borde superior del viewport.
- `start: "60% top"`: cuando el 60 % de la sección cruza el borde superior.
- `start: "40% top"`: cuando el 40 % de la sección cruza el borde superior.

El **progreso** de la animación va de 0 a 1 entre esos dos puntos y `scrub` lo ata directamente al scroll.

### 2.4 Por qué `scrub`

| Valor | Comportamiento |
| --- | --- |
| `scrub: true` | La animación sigue al scroll sin suavizado adicional |
| `scrub: 1` | Añade ~1 s de interpolación; sensación de inercia |
| `scrub: 1.5` | Más “peso”; ideal para capas de fondo |

El grano usa `1.5` para sentirse lejano; el contenido usa `0.8` para responder más rápido y no quedarse “flotando” al salir.

### 2.5 Por qué `ease: "none"`

Con `scrub`, GSAP calcula el progreso a partir de la posición del scroll. Si se aplicara un easing (por ejemplo `power2.out`), el movimiento dejaría de ser lineal respecto al scroll y se percibiría un tirón o una desincronización. `ease: "none"` garantiza que cada píxel de scroll produzca el mismo avance.

### 2.6 Integración con Lenis

`SmoothScrollProvider` alimenta `ScrollTrigger.update` desde el evento `scroll` de Lenis y usa `gsap.ticker` como único loop. Por eso estas animaciones leen la posición **interpolada** del scroll suave y no el `scrollY` nativo. Sin esa integración, el parallax se dispararía en momentos distintos a los que el usuario ve.

---

## 3. `TextReveal` en el Hero

### 3.1 Uso

```tsx
<TextReveal
  as="h1"
  text="El arte lento de la extracción perfecta."
  delay={2.1}
  className="font-serif text-6xl leading-[0.95] tracking-tight text-espresso md:text-8xl lg:text-9xl"
/>

<TextReveal
  as="p"
  text="Granos de origen único tostados en pequeños lotes cada semana para despertar cada matiz en tu taza."
  delay={2.45}
  stagger={0.025}
  className="mt-8 max-w-xl text-lg leading-relaxed text-roast/80 md:text-xl"
/>
```

El titular usa el `stagger` por defecto (`0.045`) para un ritmo pausado; el párrafo baja a `0.025` porque tiene muchas más palabras y necesita entrar antes de que el usuario empiece a leer.

### 3.2 Coordinación con el Preloader

Los delays no son arbitrarios. El timeline del preloader (`Preloader.tsx`) dura aproximadamente **2,95 s**:

| Paso | Inicio aproximado | Duración |
| --- | --- | --- |
| Entrada de marca | 0,00 s | 0,60 s |
| Contador 0 → 100 | 0,40 s | 1,40 s |
| Salida de marca | 1,80 s | 0,40 s |
| Apertura de cortina | 2,05 s | 0,90 s |

`delay={2.1}` hace que el `h1` empiece justo cuando la cortina comienza a retirarse; `delay={2.45}` escalona el párrafo para que no compitan. Si se cambia la duración del preloader, **hay que recalcular estos delays**.

### 3.3 Cómo funciona la máscara

Cada palabra se renderiza con dos spans:

```tsx
<span className="inline-block overflow-hidden align-bottom">
  <span data-word className="inline-block will-change-transform">
    {word}
    {index < words.length - 1 ? "\u00A0" : ""}
  </span>
</span>
```

- El span exterior recorta (`overflow-hidden`).
- El span interior arranca en `yPercent: 110` (fuera de la máscara, por abajo) y sube a `0`.
- `will-change-transform` promueve el span interior a una capa de GPU.
- `\u00A0` es un espacio no separable. Un espacio normal podría colapsarse entre `inline-block` y romper el ritmo visual.

La animación:

```tsx
gsap.fromTo(words,
  { yPercent: 110, opacity: 0 },
  {
    yPercent: 0,
    opacity: 1,
    duration: 0.85,
    stagger: 0.045,
    delay: 2.1,
    ease: "power4.out",
  }
);
```

### 3.4 Accesibilidad del texto dividido

El contenedor lleva `aria-label={text}` con la frase completa. Sin ese atributo, un lector de pantalla interpretaría decenas de spans y leería el titular con pausas antinaturales. Los spans internos no necesitan `aria-hidden` porque el `aria-label` del padre sustituye el nombre accesible.

---

## 4. `MagneticButton`

```tsx
<MagneticButton href="#carta">Explorar la carta</MagneticButton>
```

### 4.1 Atracción magnética

```tsx
const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });

const { left, top, width, height } = el.getBoundingClientRect();
const relX = e.clientX - (left + width / 2);
const relY = e.clientY - (top + height / 2);

xTo(relX * strength);
yTo(relY * strength);
```

- `strength = 0.35` por defecto: el botón recorre el 35 % de la distancia al cursor.
- `quickTo` reutiliza una función de interpolación; no crea un tween por cada `mousemove`.
- `elastic.out(1, 0.4)` produce un retorno con rebote sutil.

### 4.2 Parallax interno

El texto se mueve al **45 %** del desplazamiento del botón:

```tsx
textXTo(relX * strength * 0.45);
textYTo(relY * strength * 0.45);
```

Ese desfase crea profundidad: el botón “persigue” al cursor y el texto lo acompaña con más resistencia.

### 4.3 Desactivación por dispositivo

```tsx
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(pointer: coarse)").matches;
if (prefersReducedMotion || isTouch) return;
```

En táctil no hay hover real y el efecto interferiría con el scroll. En reduced motion se elimina por completo.

### 4.4 Relleno líquido en CSS

El hover no usa JS:

```tsx
<span
  aria-hidden="true"
  className="absolute inset-0 translate-y-full rounded-full bg-caramel transition-transform duration-500 ease-expo-out group-hover:translate-y-0"
/>
```

La capa nace desplazada hacia abajo (`translate-y-full`) y sube al hacer hover sobre el `group`. El texto está en `relative z-10` para quedar por encima.

### 4.5 Polimorfismo

El componente renderiza `<a>` si recibe `href` y `<button>` si recibe `onClick`, manteniendo las clases y la animación compartidas. El `ref` se tipa como `HTMLElement` y se castea al elemento concreto en cada rama.

---

## 5. Escena WebGL: `HeroCanvas`

### 5.1 Carga diferida

```tsx
const HeroCanvas = dynamic(
  () => import("@/components/three/HeroCanvas").then((m) => m.HeroCanvas),
  { ssr: false }
);
```

Three.js no se evalúa en servidor. El canvas se monta solo en cliente y no bloquea el HTML inicial.

### 5.2 Detección de movimiento reducido

```tsx
const [reducedMotion, setReducedMotion] = useState(false);

useEffect(() => {
  setReducedMotion(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}, []);

if (reducedMotion) return null;
```

Si el usuario prefiere movimiento reducido, la escena entera desaparece. Es una decisión deliberada: un canvas 3D animado no tiene una versión “estática” útil para esta sección.

> **Limitación menor:** el estado inicial es `false`, por lo que el canvas puede montarse durante un frame antes de que el efecto detecte la preferencia. Al ser `dynamic` con `ssr: false`, no hay problema de hidratación, pero sí un posible parpadeo mínimo en equipos lentos.

### 5.3 Contenedor

```tsx
<div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-85">
  <Canvas
    dpr={[1, 2]}
    camera={{ position: [0, 0, 5.5], fov: 42 }}
    gl={{ alpha: true, antialias: true }}
  >
```

| Propiedad | Valor | Motivo |
| --- | --- | --- |
| `dpr={[1, 2]}` | 1–2 | Evita renderizar a 3× en pantallas Retina y mantener fps |
| `camera.fov` | `42` | Efecto teleobjetivo, menos distorsión |
| `gl.alpha` | `true` | Fondo transparente sobre el crema |
| `gl.antialias` | `true` | Bordes suaves |
| `pointer-events-none` | — | No bloquea CTA ni selección |
| `opacity-85` | — | Integra la escena con el fondo |

### 5.4 Iluminación

| Luz | Posición | Intensidad | Color | Rol |
| --- | --- | --- | --- | --- |
| `ambientLight` | — | 0.65 | `#f6f1ea` | Base uniforme crema |
| `directionalLight` | `[4, 5, 4]` | 1.8 | `#fff5e6` | Luz principal cálida |
| `pointLight` | `[-3, -2, 2]` | 1.4 | `#b87333` | Cobre lateral desde abajo |
| `directionalLight` | `[-4, 2, -3]` | 1.2 | `#d9c5b2` | Relleno latte desde atrás |

La combinación busca la luz de un tostadero: cálida, lateral y con un rebote cobrizo.

### 5.5 Cámara ligada al scroll (`ScrollCameraRig`)

```tsx
useFrame(({ camera }, delta) => {
  const progress = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
  const targetZ = 5.5 - progress * 1.4;
  const targetY = progress * 0.65;
  const targetRotX = -progress * 0.12;

  const factor = Math.min(1, delta * 4);
  camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, factor);
  camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, factor);
  camera.rotation.x = THREE.MathUtils.lerp(camera.rotation.x, targetRotX, factor);
});
```

- `progress` se normaliza a `[0, 1]` durante la primera altura de viewport.
- La cámara se acerca (`z` de 5.5 a 4.1), sube (`y` a 0.65) y bascula (`rotX` a -0.12 rad).
- `delta * 4` hace que la interpolación sea independiente del framerate. `Math.min(1, ...)` evita saltos si un frame tarda demasiado.
- Al no usar `ScrollTrigger`, no hay dependencia del DOM; `useFrame` lee `window.scrollY` directamente. La integración con Lenis es implícita porque el scroll real se actualiza suavemente.

### 5.6 `Suspense`

```tsx
<Suspense fallback={null}>
  <ScrollCameraRig />
  <WarmHalo />
  <SteamShader />
  <CoffeeBean />
  <AromaParticles />
  <Sparkles ... />
</Suspense>
```

Permite que los componentes 3D se carguen de forma asíncrona sin romper el canvas.

### 5.7 `Sparkles` de drei

```tsx
<Sparkles
  position={[1.55, 0.1, 0]}
  count={28}
  scale={4}
  size={1.6}
  speed={0.3}
  opacity={0.45}
  color="#b87333"
/>
```

Destellos sutiles alrededor del grano. `count` bajo, `speed` lenta y opacidad media para que no compitan con el resto de la escena.

---

## 6. `CoffeeBean`: geometría procedural

### 6.1 Deformación de una esfera

Se parte de `SphereGeometry(1, 48, 48)` y se modifican los vértices una sola vez dentro de `useMemo`:

```tsx
const geo = new THREE.SphereGeometry(1, 48, 48);
const pos = geo.attributes.position;

for (let i = 0; i < pos.count; i++) {
  let x = pos.getX(i);
  let y = pos.getY(i);
  let z = pos.getZ(i);

  x *= 0.88;
  y *= 1.32;
  z *= 0.68;

  if (z > 0) {
    const sCurve = 0.065 * Math.sin(y * 2.1);
    const distFromCrease = Math.abs(x - sCurve);
    const creaseDepth = Math.exp(-Math.pow(distFromCrease / 0.13, 2));
    z -= creaseDepth * 0.34 * Math.cos((y / 1.32) * (Math.PI / 2));
  }

  pos.setXYZ(i, x, y, z);
}

geo.computeVertexNormals();
```

### 6.2 Matemáticas del surco

| Fórmula | Efecto |
| --- | --- |
| `x * 0.88`, `y * 1.32`, `z * 0.68` | Silueta ovalada de haba |
| `sCurve = 0.065 * sin(y * 2.1)` | La línea central del surco no es recta: serpentea |
| `distFromCrease = abs(x - sCurve)` | Distancia horizontal al surco |
| `exp(-(dist / 0.13)²)` | Caída gaussiana: el surco solo afecta cerca del centro |
| `* 0.34` | Profundidad máxima |
| `* cos((y / 1.32) * π/2)` | El surco se desvanece en los polos del grano |

### 6.3 Normales

`computeVertexNormals()` es obligatorio después de deformar. Las normales originales apuntaban hacia fuera de una esfera perfecta; sin recalcularlas, la luz no dibujaría el surco y el sombreado se vería plano o invertido.

### 6.4 Seguimiento del puntero

```tsx
pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
pointer.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
```

- Normaliza a `[-1, 1]`.
- Invierte Y porque el DOM crece hacia abajo y el espacio 3D hacia arriba.
- El listener es global y `{ passive: true }`.
- Se guarda en `useRef`, no en estado, para no re-renderizar.

En `useFrame`:

```tsx
const targetRotY = state.clock.elapsedTime * 0.25 + pointer.current.x * 0.55;
const targetRotX = pointer.current.y * 0.35;

group.rotation.y = THREE.MathUtils.lerp(
  group.rotation.y,
  targetRotY,
  Math.min(1, delta * 3.5)
);
group.rotation.x = THREE.MathUtils.lerp(
  group.rotation.x,
  targetRotX,
  Math.min(1, delta * 3.5)
);
```

La rotación continua (una vuelta cada ~25 s) se suma a la inclinación por puntero. El `lerp` con `delta` suaviza el seguimiento.

### 6.5 Flotación y material

```tsx
<Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.45}>
  <group ref={groupRef} position={[1.55, 0.05, 0]} scale={0.95}>
    <mesh geometry={geometry}>
      <meshStandardMaterial color="#3b261d" roughness={0.38} metalness={0.18} />
    </mesh>
  </group>
</Float>
```

`Float` aporta oscilación idle. El material tiene un ligero `metalness` para simular los aceites del café y `roughness` medio para evitar un acabado plástico.

### 6.6 Gestión de memoria

```tsx
useEffect(() => {
  return () => geometry.dispose();
}, [geometry]);
```

La geometría se libera de la GPU al desmontar. Sin esto, cada montaje dejaría memoria retenida.

---

## 7. `SteamShader`: vapor procedural en GLSL

### 7.1 Geometría

```tsx
<mesh position={[1.55, 0.9, -0.6]} material={material}>
  <planeGeometry args={[2.2, 3.6, 16, 32]} />
</mesh>
```

Los segmentos `(16, 32)` son imprescindibles: el vertex shader desplaza vértices lateralmente. Un plano de 2 triángulos solo podría inclinarse, no ondularse.

### 7.2 Vertex shader

```glsl
uniform float uTime;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;
  float sway = sin(pos.y * 2.2 - uTime * 1.4) * 0.16 * uv.y;
  pos.x += sway;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
```

- `sin(pos.y * 2.2 - uTime * 1.4)`: onda que viaja en el tiempo.
- `0.16`: amplitud máxima.
- `* uv.y`: la base no se mueve y la parte superior se dispersa más.

### 7.3 Fragment shader: ruido y FBM

```glsl
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p *= 2.05;
    amp *= 0.5;
  }
  return value;
}
```

- `hash`: pseudoaleatorio determinista.
- `noise`: value noise con interpolación suave (quíntica simplificada).
- `fbm`: 4 octavas de ruido; cada una duplica la frecuencia y reduce la amplitud.

### 7.4 Máscaras y alfa

```glsl
vec2 uv = vec2(vUv.x * 2.5, vUv.y * 3.2 - uTime * 0.35);
float n = fbm(uv);

float edgeX = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
float edgeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);

float alpha = smoothstep(0.32, 0.85, n) * edgeX * edgeY * 0.42;
gl_FragColor = vec4(uColor, alpha);
```

- Las UV se estiran y desplazan para simular ascenso.
- `edgeX`/`edgeY` difuminan los cuatro bordes y evitan el “rectángulo recortado”.
- `smoothstep(0.32, 0.85, n)` convierte el ruido continuo en zonas densas y transparentes.
- `0.42` limita la opacidad máxima.

### 7.5 Configuración del material

```tsx
new THREE.ShaderMaterial({
  vertexShader: VERTEX_SHADER,
  fragmentShader: FRAGMENT_SHADER,
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color("#b87333") },
  },
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
});
```

- `transparent`: habilita el alfa.
- `depthWrite: false`: evita que el vapor ocluya objetos detrás y permite mezclar capas.
- `DoubleSide`: visible desde ambos lados.

`uTime` se actualiza en `useFrame` y el material se libera con `.dispose()`.

---

## 8. `WarmHalo`: bloom falso sin post-procesado

### 8.1 Shader

```glsl
float dist = distance(vUv, vec2(0.5));
float pulse = 1.0 + sin(uTime * 1.2) * 0.04;
float glow = smoothstep(0.5 * pulse, 0.0, dist);
glow = pow(glow, 2.2);
vec3 color = mix(uColorOuter, uColorInner, glow);
gl_FragColor = vec4(color, glow * 0.38);
```

- `distance` al centro.
- `pulse` hace oscilar el radio ±4 %.
- `smoothstep` crea el degradado radial.
- `pow(glow, 2.2)` acentúa el centro.
- Mezcla cobre (`#b87333`) y crema (`#f6f1ea`).
- Opacidad máxima `0.38`.

### 8.2 Por qué no se usa `UnrealBloomPass`

Un pase de post-procesado requiere render target, blur multi-pasada y composición. Para un halo estático con pulso, un plano con shader produce un resultado visual similar con **un solo draw call** y sin `EffectComposer`. Es la decisión clave para mantener 60 fps en móviles.

### 8.3 Posición

`[1.55, 0.05, -1.2]`: alineado con el grano en X, ligeramente elevado y detrás en Z para dar profundidad.

---

## 9. `AromaParticles`: partículas eficientes

### 9.1 Datos deterministas

```tsx
function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
```

`Math.random()` cambiaría las posiciones en cada render. Con una semilla determinista, las 120 partículas mantienen su distribución aunque React vuelva a renderizar.

### 9.2 Buffers tipados

```tsx
const positions = new Float32Array(PARTICLE_COUNT * 3);
const speedArr = new Float32Array(PARTICLE_COUNT);
const phaseArr = new Float32Array(PARTICLE_COUNT);

const geo = new THREE.BufferGeometry();
geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
```

- `Float32Array` es el formato nativo de WebGL.
- Un solo atributo `position` con 3 componentes por partícula.
- Velocidad y fase viven en arrays paralelos, fuera de la geometría.

### 9.3 Loop sin asignaciones

```tsx
for (let i = 0; i < PARTICLE_COUNT; i++) {
  const i3 = i * 3;
  array[i3 + 1] += delta * speeds[i];
  array[i3] += Math.sin(time * 0.8 + phases[i]) * delta * 0.08;

  if (array[i3 + 1] > 2.6) {
    array[i3 + 1] = -2.6;
  }
}
posAttr.needsUpdate = true;
```

- `delta * speed` hace el ascenso independiente del framerate.
- La oscilación horizontal usa la fase única de cada partícula.
- El **wrap-around** recicla partículas: al superar `y = 2.6`, vuelven a `-2.6`.
- `needsUpdate` sube el array actualizado a la GPU.

### 9.4 Material

```tsx
<pointsMaterial
  color="#b87333"
  size={0.032}
  sizeAttenuation
  transparent
  opacity={0.55}
  depthWrite={false}
/>
```

`sizeAttenuation` da perspectiva real. `depthWrite={false}` evita que las partículas se tapen entre sí de forma errónea, la regla de oro para transparencias en Three.js.

---

## 10. Grano de fondo del Hero

Además del `NoiseOverlay` global, el Hero tiene su propia capa de grano con parallax:

```tsx
<div
  ref={grainRef}
  aria-hidden="true"
  className="pointer-events-none absolute inset-0 -z-10 opacity-[0.04]"
  style={{
    backgroundImage: `url("data:image/svg+xml,...feTurbulence...")`,
    backgroundSize: "200px 200px",
  }}
/>
```

Es un SVG inline con `feTurbulence` (`fractalNoise`, `numOctaves="4"`, `stitchTiles="stitch"`). No hay petición de red ni JS. La capa se mueve con `yPercent: -20` para reforzar la profundidad.

> El `z-index: -10` la coloca detrás del contenido, pero dentro del contexto de apilamiento de la sección. No afecta a la navbar ni a los overlays globales.

---

## 11. Accesibilidad

| Aspecto | Implementación |
| --- | --- |
| Movimiento reducido | Se cancelan parallax, texto, botón magnético y canvas |
| Canvas decorativo | `aria-hidden="true"` en el contenedor |
| Texto dividido | `aria-label` con la frase completa en `TextReveal` |
| Botón | `<a>` real con `href`, foco y activación nativos |
| Contraste | Texto espresso sobre crema; metadatos con opacidades controladas |
| Selección | El canvas no intercepta eventos (`pointer-events-none`) |
| Táctil | El efecto magnético se desactiva con `pointer: coarse` |

---

## 12. Rendimiento

| Técnica | Beneficio |
| --- | --- |
| `dynamic(..., { ssr: false })` | Three.js no entra en el bundle inicial ni en SSR |
| `dpr={[1, 2]}` | Evita 3× en Retina |
| `useMemo` para geometría/materiales | No se recrean por render |
| `.dispose()` en cleanup | Libera VRAM |
| `Float32Array` + actualización in-place | Cero asignaciones por frame |
| Shaders procedurales | Sin texturas ni secuencias de imágenes |
| Halo con shader | Evita post-procesado |
| `quickTo` | Sin tweens nuevos por `mousemove` |
| `useRef` para puntero | Cero re-renders |
| `scrub` + `ease: none` | Movimiento 1:1 con el scroll, sin cálculos extra |
| Un solo loop (GSAP ticker) | Evita rAF duplicados |

---

## 13. Recetas de modificación

### Cambiar la velocidad del parallax

Edita `yPercent` y `scrub` en `HeroSection.tsx`. Valores más negativos = desplazamiento más rápido; `scrub` más alto = más inercia.

### Cambiar el titular o el párrafo

Actualiza la prop `text` de `TextReveal`. No cambies los `delay` salvo que también modifiques el preloader. Si el texto es más largo, considera reducir `stagger` para que termine antes.

### Cambiar la posición del grano 3D

Ajusta `position` en `CoffeeBean` (`[1.55, 0.05, 0]`), `SteamShader` (`[1.55, 0.9, -0.6]`), `WarmHalo` (`[1.55, 0.05, -1.2]`), `AromaParticles` (centro en `1.55`) y `Sparkles` (`[1.55, 0.1, 0]`). Todos comparten la misma X para mantener la composición.

### Cambiar la cámara

Modifica `camera={{ position: [0, 0, 5.5], fov: 42 }}` en `HeroCanvas` y los valores objetivo de `ScrollCameraRig`. Si cambias `fov`, revisa que el grano siga dentro del encuadre.

### Desactivar la escena 3D temporalmente

Sustituye `<HeroCanvas />` por `null` en `HeroSection.tsx`. El resto del Hero sigue funcionando; el `z-0` desaparece y el fondo queda limpio.

### Añadir una capa de parallax nueva

1. Crea un `ref`.
2. Añade el elemento con `absolute` y el `z-index` adecuado.
3. Registra un `gsap.to` dentro del `gsap.context` existente.
4. Usa `ease: "none"` y un `scrub` coherente con las demás capas.

---

## 14. Checklist de QA

- [ ] Con `prefers-reduced-motion: reduce`, no hay parallax, ni canvas, ni animación de texto.
- [ ] El titular y el párrafo aparecen después de que el preloader abra la cortina.
- [ ] El texto no se rompe ni pierde espacios entre palabras.
- [ ] Un lector de pantalla lee el titular completo, no palabra por palabra.
- [ ] El CTA es clicable y seleccionable aunque el canvas esté encima.
- [ ] El botón magnético vuelve suavemente al centro al salir.
- [ ] En táctil no hay efecto magnético y el scroll funciona con normalidad.
- [ ] La escena 3D no provoca scroll horizontal.
- [ ] El grano 3D gira con el ratón y flota sin saltos.
- [ ] El vapor no genera artefactos de transparencia.
- [ ] El halo no tapa el grano ni el texto.
- [ ] Las partículas no se reinician de golpe al hacer resize.
- [ ] En móvil, el Hero ocupa al menos el alto de pantalla y los metadatos no se solapan.
- [ ] Al navegar fuera y volver, no quedan `ScrollTrigger` duplicados ni animaciones fantasma.
- [ ] La consola no muestra warnings de hidratación ni de WebGL.

---

## 15. Limitaciones conocidas

- El canvas puede montarse un frame antes de detectar `prefers-reduced-motion`.
- `ScrollCameraRig` usa `window.scrollY`, no el valor interpolado de Lenis; el desfase es mínimo porque Lenis actualiza el scroll real, pero no es exactamente el mismo frame.
- No hay versión estática de la escena 3D: con reduced motion se elimina por completo.
- La composición asume que el grano está a la derecha (`x = 1.55`); si se cambia el layout a una columna centrada, hay que recolocar todas las piezas.
