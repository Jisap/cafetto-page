"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

/**
 * Vertex Shader de la imagen líquida.
 * @description
 * Es un shader de "paso a través" (pass-through). 
 * No deforma la geometría porque la distorsión se calcula a nivel de píxel 
 * en el Fragment Shader manipulando las coordenadas UV de la textura.
 */
const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Fragment Shader de la imagen líquida.
 * @description
 * Genera el efecto de ondulación y aberración cromática:
 * 1. Calcula la distancia de cada píxel a la posición del mouse (uMouse).
 * 2. Crea una onda sinusoidal que decae exponencialmente con la distancia (ripple).
 * 3. Desplaza las coordenadas UV de muestreo en la dirección opuesta al mouse.
 * 4. Aplica aberración cromática: muestrea los canales R, G y B de la textura 
 *    con desplazamientos ligeramente diferentes, creando ese efecto de "lente de agua" 
 *    o separación de colores en los bordes de la onda.
 */
const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    
    // Distancia euclidiana desde el píxel actual hasta la posición del mouse
    float dist = distance(uv, uMouse);
    
    // Onda: sin() crea el patrón de anillos, exp() hace que la onda se desvanezca 
    // rápidamente a medida que se aleja del centro (decaimiento exponencial)
    float ripple = sin(dist * 18.0 - uTime * 4.5) * exp(-dist * 4.5);

    // Vector de desplazamiento: dirección normalizada desde el mouse, 
    // multiplicada por la fuerza de la onda y el estado de hover (0 a 1)
    vec2 offset = normalize(uv - uMouse + 0.0001) * ripple * 0.035 * uHover;

    // Aberración cromática sutil:
    // Muestreamos la textura 3 veces, desplazando cada canal de color (RGB) 
    // una cantidad diferente para simular la dispersión de la luz en el agua.
    float r = texture2D(uTexture, uv + offset * 1.15).r;
    float g = texture2D(uTexture, uv + offset).g;
    float b = texture2D(uTexture, uv + offset * 0.85).b;

    gl_FragColor = vec4(r, g, b, 1.0);
  }
`;

interface LiquidPlaneProps {
  src: string;
  hoveredRef: MutableRefObject<boolean>;
  mouseRef: MutableRefObject<THREE.Vector2>;
}

/**
 * Componente interno que renderiza el plano con el shader aplicado.
 * Se mantiene separado para aislar la lógica de Three.js y el uso de useFrame.
 */
function LiquidPlane({ src, hoveredRef, mouseRef }: LiquidPlaneProps) {
  // useTexture de @react-three/drei carga la imagen y la convierte en textura WebGL
  const texture = useTexture(src);

  // useThree nos da acceso al estado global del Canvas, como el tamaño del viewport
  const { viewport } = useThree();

  // useMemo es CRÍTICO aquí. Evita recrear el ShaderMaterial en cada render de React.
  // Solo se recrea si la textura cambia (lo cual es raro).
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTexture: { value: texture },
          uHover: { value: 0 },      // 0 = sin efecto, 1 = efecto máximo
          uTime: { value: 0 },       // Tiempo para animar la onda
          uMouse: { value: new THREE.Vector2(0.5, 0.5) }, // Posición normalizada del mouse
        },
      }),
    [texture]
  );

  // Limpieza de memoria de la GPU al desmontar
  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  // useFrame se ejecuta ~60 veces por segundo. Aquí interpolamos los valores 
  // para que las transiciones sean suaves (easing) y no saltos bruscos.
  useFrame((state, delta) => {
    // 1. Actualizar el tiempo para que la onda se mueva
    material.uniforms.uTime.value = state.clock.elapsedTime;

    // 2. Interpolar (lerp) el valor de hover entre 0 y 1.
    // delta * 6 define la velocidad de la transición (más alto = más rápido).
    // Usar lerp aquí es lo que hace que el efecto "aparezca" y "desaparezca" suavemente.
    material.uniforms.uHover.value = THREE.MathUtils.lerp(
      material.uniforms.uHover.value,
      hoveredRef.current ? 1 : 0,
      Math.min(1, delta * 6)
    );

    // 3. Interpolar la posición del mouse hacia la posición actual del ref.
    // delta * 8 hace que el centro de la onda siga al mouse con un ligero retraso orgánico.
    (material.uniforms.uMouse.value as THREE.Vector2).lerp(
      mouseRef.current,
      Math.min(1, delta * 8)
    );
  });

  return (
    // Escalamos el mesh para que coincida exactamente con las dimensiones del viewport del Canvas.
    // Esto hace que el componente sea inherentemente responsive sin necesidad de CSS complejo.
    <mesh scale={[viewport.width, viewport.height, 1]} material={material}>
      {/* 
        args={[1, 1, 1, 1]} -> ancho, alto, segmentosX, segmentosY.
        Como el Vertex Shader NO deforma la geometría (solo el Fragment Shader distorsiona la textura),
        NO necesitamos segmentos extra. 1x1 es lo más óptimo para el rendimiento.
      */}
      <planeGeometry args={[1, 1, 1, 1]} />
    </mesh>
  );
}

interface LiquidImageProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Imagen WebGL con distorsión líquida y aberración cromática sutil al hover.
 * 
 * @description
 * Componente de alto nivel que envuelve el Canvas 3D en un contenedor DOM 
 * para capturar eventos de mouse y gestionar la accesibilidad.
 * 
 * @performance
 * Usa `useRef` en lugar de `useState` para trackear el mouse y el hover.
 * Si usáramos `useState`, cada movimiento del mouse (cientos de veces por segundo) 
 * dispararía un re-render de React, colapsando el rendimiento. `useRef` permite 
 * actualizar los valores silenciosamente y que `useFrame` los lea directamente.
 */
export function LiquidImage({ src, alt, className = "" }: LiquidImageProps) {
  // Refs para comunicar el estado del DOM al loop de animación de Three.js sin re-renders
  const hoveredRef = useRef(false);
  const mouseRef = useRef(new THREE.Vector2(0.5, 0.5));
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }, []);

  if (reducedMotion) {
    return (
      <img
        src={src}
        alt={alt}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  // Calcula la posición del mouse en coordenadas UV normalizadas (0.0 a 1.0)
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current.set(
      (e.clientX - rect.left) / rect.width,
      // ¡IMPORTANTE!: Invertimos el eje Y (1 - ...) porque las coordenadas del DOM 
      // empiezan arriba (0), pero las coordenadas UV de WebGL empiezan abajo (0).
      1 - (e.clientY - rect.top) / rect.height
    );
  };

  return (
    <div
      data-cursor="Ondular" // Hook para posibles cursores personalizados globales
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
        // Opcional: podríamos resetear mouseRef a 0.5, 0.5 aquí si quisiéramos 
        // que la onda vuelva al centro al salir, pero dejarlo donde está suele verse más natural.
      }}
      onMouseMove={handleMouseMove}
      className={`relative h-full w-full overflow-hidden ${className}`}
      role="img" // Accesibilidad: indica que este div funciona como una imagen
      aria-label={alt} // Accesibilidad: proporciona el texto alternativo para lectores de pantalla
    >
      <Canvas
        dpr={[1, 2]} // Limita el DPR para equilibrar nitidez y rendimiento en pantallas Retina
        camera={{ position: [0, 0, 1], fov: 50 }} // Cámara ortográfica/perpectiva frontal simple
        gl={{ antialias: true }} // Suaviza los bordes de la geometría (aunque aquí es solo un plano)
      >
        <Suspense fallback={null}>
          <LiquidPlane
            src={src}
            hoveredRef={hoveredRef}
            mouseRef={mouseRef}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}